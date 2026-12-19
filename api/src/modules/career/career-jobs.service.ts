import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, desc, eq } from "drizzle-orm";

import type { SessionUser } from "@/auth/auth.types";
import { DATABASE } from "@/db/drizzle/drizzle.module";
import type { Database } from "@/db/drizzle/drizzle.client";
import {
  appSettings,
  careerApplications,
  careerAssessments,
  careerCandidateProfiles,
  careerExamAttempts,
  careerInterviews,
  careerJobs,
  careerOffers,
  user as userTable,
  type CareerApplicationRow,
  type CareerJobRow,
} from "@/db/drizzle/schema";
import { sanitizeText, slugify } from "@/_shared/text";
import { uuid } from "@/_shared/team-helpers";
import {
  formatDate,
  formatDateTime,
  relativePosted,
  round2,
  stageLabel,
} from "@/modules/career/career.constants";
import { toCandidateProfile } from "@/modules/career/career-auth.service";
import type {
  CareerSettingsDto,
  CreateApplicationDto,
  CreateJobDto,
  InviteExamDto,
  ShortlistDto,
  UpdateCandidateProfileDto,
  UpdateJobDto,
} from "@/modules/career/dto/career.dto";

export type CareerJobDto = {
  id: string;
  slug: string;
  title: string;
  company: string;
  category: string;
  team: string;
  location: string;
  experience: string;
  salary: string;
  type: string;
  mode: string;
  posted: string;
  postedAt: string;
  summary: string;
  description: string;
  status: string;
  applicants?: number;
  exam?: string;
  href: string;
};

const toJobDto = (row: CareerJobRow, applicants?: number, exam?: string): CareerJobDto => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  company: row.company,
  category: row.category,
  team: row.category,
  location: row.location,
  experience: row.experience,
  salary: row.salary,
  type: row.employmentType,
  mode: row.workMode,
  posted: relativePosted(row.postedAt),
  postedAt: row.postedAt.toISOString(),
  summary: row.summary,
  description: row.description || row.summary,
  status: row.status,
  ...(applicants === undefined ? {} : { applicants }),
  ...(exam === undefined ? {} : { exam }),
  href: `/career/jobs/${row.slug}`,
});

@Injectable()
export class CareerJobsService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /* ------------------------------- public -------------------------------- */

  async listPublicJobs(): Promise<{ jobs: CareerJobDto[] }> {
    const rows = await this.db
      .select()
      .from(careerJobs)
      .where(eq(careerJobs.status, "active"))
      .orderBy(desc(careerJobs.postedAt));

    return { jobs: rows.map((row) => toJobDto(row)) };
  }

  async getPublicJob(slugOrId: string): Promise<{ job: CareerJobDto }> {
    const [row] = await this.db
      .select()
      .from(careerJobs)
      .where(
        slugOrId.startsWith("JOB-")
          ? eq(careerJobs.id, slugOrId)
          : eq(careerJobs.slug, slugOrId),
      )
      .limit(1);
    if (!row || row.status === "closed") throw new NotFoundException("Job not found");
    return { job: toJobDto(row) };
  }

  private async nextApplicationId(): Promise<string> {
    const year = new Date().getFullYear();
    const rows = await this.db.select({ id: careerApplications.id }).from(careerApplications);
    const prefix = `APP-${year}-`;
    let max = 8491;
    for (const row of rows) {
      if (!row.id.startsWith(prefix)) continue;
      const num = Number(row.id.slice(prefix.length));
      if (Number.isFinite(num) && num > max) max = num;
    }
    const existing = new Set(rows.map((row) => row.id));
    let next = max + 1;
    while (existing.has(`${prefix}${String(next).padStart(4, "0")}`)) next += 1;
    return `${prefix}${String(next).padStart(4, "0")}`;
  }

  async createApplication(dto: CreateApplicationDto, currentUser: SessionUser | null) {
    const email = dto.email.trim().toLowerCase();
    const name = sanitizeText(dto.name, 120);
    if (!name) throw new BadRequestException("Name is required");

    const [job] = await this.db
      .select()
      .from(careerJobs)
      .where(
        dto.jobId
          ? eq(careerJobs.id, dto.jobId)
          : eq(careerJobs.slug, dto.jobSlug ?? dto.jobId ?? ""),
      )
      .limit(1);
    if (!job || job.status !== "active") throw new NotFoundException("Job not found");

    const existing = await this.db
      .select({ id: careerApplications.id })
      .from(careerApplications)
      .where(and(eq(careerApplications.jobId, job.id), eq(careerApplications.candidateEmail, email)))
      .limit(1);
    if (existing.length > 0) {
      throw new ConflictException("You have already applied for this role");
    }

    const profile = await this.profileByEmail(email);
    const id = await this.nextApplicationId();
    const [row] = await this.db
      .insert(careerApplications)
      .values({
        id,
        userId: currentUser?.id ?? profile?.userId ?? null,
        jobId: job.id,
        candidateName: name,
        candidateEmail: email,
        candidatePhone: sanitizeText(dto.phone ?? profile?.phone, 24),
        location: sanitizeText(dto.location ?? profile?.location, 160) || job.location,
        experience: sanitizeText(dto.experience ?? profile?.experience, 80),
        skills: profile?.skills ?? [],
        resumeUrl: sanitizeText(dto.resumeUrl ?? profile?.resumeUrl, 1000),
        portfolioUrl: sanitizeText(dto.portfolioUrl, 500),
        message: sanitizeText(dto.message, 4000),
        aiMatch: 86,
        stage: "applied",
        currentStage: "Under Review",
        status: "Under Review",
        assessmentStatus: "Pending",
      })
      .returning();

    return { id: row.id, application: row };
  }

  /* ------------------------------- candidate ------------------------------ */

  private async profileByEmail(email: string) {
    const [row] = await this.db
      .select()
      .from(careerCandidateProfiles)
      .where(eq(careerCandidateProfiles.email, email.trim().toLowerCase()))
      .limit(1);
    return row ?? null;
  }

  private async candidateProfile(user: SessionUser) {
    const [byUser] = await this.db
      .select()
      .from(careerCandidateProfiles)
      .where(eq(careerCandidateProfiles.userId, user.id))
      .limit(1);
    if (byUser) return byUser;
    const byEmail = await this.profileByEmail(user.email);
    if (byEmail) return byEmail;

    const [created] = await this.db
      .insert(careerCandidateProfiles)
      .values({
        id: uuid(),
        userId: user.id,
        fullName: user.name ?? user.email.split("@")[0],
        email: user.email.trim().toLowerCase(),
      })
      .returning();
    return created;
  }

  async getProfile(user: SessionUser) {
    const row = await this.candidateProfile(user);
    return { profile: toCandidateProfile(row) };
  }

  async updateProfile(user: SessionUser, dto: UpdateCandidateProfileDto) {
    const existing = await this.candidateProfile(user);
    const patch: Record<string, unknown> = { updatedAt: new Date() };

    const stringFields: Array<[keyof UpdateCandidateProfileDto, string, number]> = [
      ["fullName", "fullName", 120],
      ["phone", "phone", 24],
      ["location", "location", 160],
      ["dateOfBirth", "dateOfBirth", 40],
      ["gender", "gender", 40],
      ["qualification", "qualification", 160],
      ["college", "college", 200],
      ["university", "university", 200],
      ["passingYear", "passingYear", 20],
      ["score", "score", 40],
      ["experience", "experience", 80],
      ["candidateType", "candidateType", 40],
      ["currentCompany", "currentCompany", 160],
      ["designation", "designation", 120],
      ["resumeName", "resumeName", 200],
      ["resumeUrl", "resumeUrl", 1000],
      ["resumeText", "resumeText", 12000],
      ["linkedinUrl", "linkedinUrl", 500],
      ["githubUrl", "githubUrl", 500],
      ["certifications", "certifications", 2000],
      ["keyProjects", "keyProjects", 2000],
    ];

    for (const [dtoKey, column, limit] of stringFields) {
      const value = dto[dtoKey];
      if (typeof value === "string") patch[column] = sanitizeText(value, limit);
    }
    if (Array.isArray(dto.skills)) {
      patch.skills = dto.skills
        .map((skill) => sanitizeText(skill, 80))
        .filter(Boolean)
        .slice(0, 40);
    }

    const next = { ...existing, ...patch } as typeof existing;
    const required = [
      next.fullName,
      next.email,
      next.phone,
      next.location,
      next.qualification,
      next.skills.length > 0,
      next.experience,
      next.resumeName || next.resumeUrl,
      next.linkedinUrl || next.githubUrl,
    ];
    const complete = required.filter(Boolean).length >= required.length - 1;
    patch.profileComplete = dto.profileComplete ?? complete;

    const [row] = await this.db
      .update(careerCandidateProfiles)
      .set(patch)
      .where(eq(careerCandidateProfiles.id, existing.id))
      .returning();

    if (patch.fullName) {
      await this.db
        .update(userTable)
        .set({ name: String(patch.fullName), updatedAt: new Date() })
        .where(eq(userTable.id, user.id));
    }

    await this.db
      .update(careerApplications)
      .set({
        candidateName: row.fullName || existing.fullName,
        candidatePhone: row.phone,
        location: row.location,
        experience: row.experience,
        skills: row.skills,
        resumeUrl: row.resumeUrl,
        updatedAt: new Date(),
      })
      .where(eq(careerApplications.candidateEmail, row.email));

    return { profile: toCandidateProfile(row) };
  }

  private async applicationsForUser(user: SessionUser): Promise<CareerApplicationRow[]> {
    const rows = await this.db
      .select()
      .from(careerApplications)
      .where(eq(careerApplications.userId, user.id))
      .orderBy(desc(careerApplications.createdAt));
    if (rows.length > 0) return rows;
    return this.db
      .select()
      .from(careerApplications)
      .where(eq(careerApplications.candidateEmail, user.email.trim().toLowerCase()))
      .orderBy(desc(careerApplications.createdAt));
  }

  async myApplications(user: SessionUser) {
    const rows = await this.applicationsForUser(user);
    const jobs = await this.db.select().from(careerJobs);
    const jobMap = new Map(jobs.map((job) => [job.id, job]));
    return {
      applications: rows.map((row) => {
        const job = jobMap.get(row.jobId);
        return {
          id: row.id,
          jobId: row.jobId,
          jobSlug: job?.slug ?? "",
          title: job?.title ?? "Role",
          company: job?.company ?? "Kavi Solutions",
          location: job?.location ?? row.location,
          applied: formatDate(row.createdAt),
          assessment: row.assessmentStatus,
          stage: row.currentStage || stageLabel(row.stage),
          stageLabel: stageLabel(row.stage),
          status: row.status,
          stageCode: row.stage,
        };
      }),
    };
  }

  async candidateDashboard(user: SessionUser) {
    const profile = await this.candidateProfile(user);
    const applications = await this.applicationsForUser(user);
    const jobs = await this.db.select().from(careerJobs).where(eq(careerJobs.status, "active"));
    const jobMap = new Map(jobs.map((job) => [job.id, job]));

    const attempts = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.userId, user.id));
    const submitted = attempts.filter((attempt) => attempt.status === "submitted");

    const allInterviews = applications.length
      ? await this.db.select().from(careerInterviews).orderBy(asc(careerInterviews.scheduledAt))
      : [];
    const myInterviews = allInterviews.filter((interview) =>
      applications.some((app) => app.id === interview.applicationId),
    );
    const upcomingInterviews = myInterviews.filter(
      (interview) => interview.status === "scheduled" || interview.status === "confirmed",
    );

    const completedTests = submitted.length;
    const avgScore = completedTests
      ? Math.round(submitted.reduce((sum, attempt) => sum + attempt.score, 0) / completedTests)
      : 0;

    const required = [
      profile.fullName,
      profile.email,
      profile.phone,
      profile.location,
      profile.qualification,
      profile.skills.length > 0,
      profile.experience,
      profile.resumeName || profile.resumeUrl,
      profile.linkedinUrl || profile.githubUrl,
    ];
    const completion = Math.round((required.filter(Boolean).length / required.length) * 100);

    return {
      profileCompletion: Math.max(10, completion),
      profileComplete: profile.profileComplete,
      metrics: {
        totalApplications: applications.length,
        upcomingTests: applications.filter((app) =>
          ["assessment_ready", "test_scheduled"].includes(app.stage),
        ).length,
        completedTests,
        avgScore,
        upcomingInterviews: upcomingInterviews.length,
      },
      profileChecklist: [
        { label: "Personal details", done: Boolean(profile.fullName && profile.email && profile.phone) },
        { label: "Education & skills", done: Boolean(profile.qualification && profile.skills.length > 0) },
        { label: "Resume uploaded", done: Boolean(profile.resumeName || profile.resumeUrl) },
        {
          label: "Portfolio & GitHub links",
          done: Boolean(profile.linkedinUrl || profile.githubUrl),
        },
      ],
      recentApplications: applications.slice(0, 5).map((row) => ({
        id: row.id,
        title: jobMap.get(row.jobId)?.title ?? "Role",
        location: jobMap.get(row.jobId)?.location ?? row.location,
        stage: row.currentStage || stageLabel(row.stage),
        status: row.status,
        stageCode: row.stage,
      })),
      recommendedJobs: jobs.slice(0, 3).map((job) => ({
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        salary: job.salary,
        match: 88 + (job.id.charCodeAt(job.id.length - 1) % 7),
      })),
    };
  }

  async candidateNotifications(user: SessionUser) {
    const applications = await this.applicationsForUser(user);
    const jobs = await this.db.select().from(careerJobs);
    const jobMap = new Map(jobs.map((job) => [job.id, job]));
    const notifications: Array<{
      id: string;
      title: string;
      detail: string;
      time: string;
      href: string;
      kind: string;
      unread: boolean;
    }> = [];

    for (const app of applications.slice(0, 6)) {
      const job = jobMap.get(app.jobId);
      if (["assessment_ready", "test_scheduled"].includes(app.stage)) {
        notifications.push({
          id: `assessment-${app.id}`,
          title: `Assessment slot ready — ${job?.title ?? "Role"}`,
          detail: "Book your preferred slot to continue the hiring process.",
          time: formatDate(app.updatedAt),
          href: "/candidate/assessments/slots",
          kind: "assessment",
          unread: true,
        });
      }
      if (app.stage === "test_completed") {
        notifications.push({
          id: `result-${app.id}`,
          title: `Assessment result ready — ${job?.title ?? "Role"}`,
          detail: "Your technical assessment has been evaluated. View your performance report.",
          time: formatDate(app.updatedAt),
          href: `/candidate/assessments/results?applicationId=${app.id}`,
          kind: "assessment",
          unread: true,
        });
      }
      if (["technical_interview", "tech_round_2", "hr_pending"].includes(app.stage)) {
        notifications.push({
          id: `interview-${app.id}`,
          title: `Application moved to ${app.currentStage || stageLabel(app.stage)}`,
          detail: `${job?.title ?? "Role"} at ${job?.company ?? "Kavi"}`,
          time: formatDate(app.updatedAt),
          href: "/candidate/interviews",
          kind: "interview",
          unread: true,
        });
      }
    }

    const interviews = await this.db
      .select()
      .from(careerInterviews)
      .orderBy(asc(careerInterviews.scheduledAt));
    for (const interview of interviews) {
      if (!applications.some((app) => app.id === interview.applicationId)) continue;
      notifications.push({
        id: `interview-${interview.id}`,
        title: `Interview ${interview.status} — ${interview.round}`,
        detail: `${formatDateTime(interview.scheduledAt)} · ${interview.interviewerName}`,
        time: formatDateTime(interview.scheduledAt),
        href: "/candidate/interviews",
        kind: "interview",
        unread: interview.status !== "completed",
      });
    }

    const offers = await this.db.select().from(careerOffers);
    for (const offer of offers) {
      if (!applications.some((app) => app.id === offer.applicationId)) continue;
      notifications.push({
        id: `offer-${offer.id}`,
        title: `Offer letter — ${offer.jobTitle}`,
        detail: `${offer.company} · respond by ${offer.respondBy || "soon"}`,
        time: formatDate(offer.updatedAt),
        href: "/candidate/offers",
        kind: "offer",
        unread: offer.status === "released",
      });
    }

    return { notifications: notifications.slice(0, 8) };
  }

  /* --------------------------------- admin -------------------------------- */

  private async nextJobId(): Promise<string> {
    const rows = await this.db.select({ id: careerJobs.id }).from(careerJobs);
    const year = new Date().getFullYear();
    const prefix = `JOB-${year}-`;
    const existing = new Set(rows.map((row) => row.id));
    let max = 430;
    for (const row of rows) {
      if (!row.id.startsWith(prefix)) continue;
      const num = Number(row.id.slice(prefix.length));
      if (Number.isFinite(num) && num > max) max = num;
    }
    let next = max + 1;
    while (existing.has(`${prefix}${String(next).padStart(3, "0")}`)) next += 1;
    return `${prefix}${String(next).padStart(3, "0")}`;
  }

  async adminListJobs() {
    const jobs = await this.db.select().from(careerJobs).orderBy(desc(careerJobs.createdAt));
    const apps = await this.db.select().from(careerApplications);
    const assessments = await this.db.select().from(careerAssessments);
    const assessmentByJob = new Map(
      assessments.filter((item) => item.jobId).map((item) => [item.jobId as string, item]),
    );
    return {
      jobs: jobs.map((job) => {
        const assessment = assessmentByJob.get(job.id);
        return toJobDto(
          job,
          apps.filter((app) => app.jobId === job.id).length,
          assessment ? assessment.name : "Pending Link",
        );
      }),
    };
  }

  async adminCreateJob(dto: CreateJobDto) {
    const title = sanitizeText(dto.title, 160);
    if (!title) throw new BadRequestException("Job title is required");
    const id = await this.nextJobId();
    const baseSlug = slugify(title) || "role";
    const existingRows = await this.db.select({ slug: careerJobs.slug }).from(careerJobs);
    const existingSlugs = new Set(existingRows.map((row) => row.slug));
    let slug = baseSlug;
    let suffix = 2;
    while (existingSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const [row] = await this.db
      .insert(careerJobs)
      .values({
        id,
        slug,
        title,
        category: sanitizeText(dto.category, 80) || "Software Development",
        company: sanitizeText(dto.company, 160) || "Kavi Solutions",
        location: sanitizeText(dto.location, 160) || "Bengaluru",
        experience: sanitizeText(dto.experience, 80) || "2–5 yrs",
        salary: sanitizeText(dto.salary ?? dto.team, 120) || "Competitive",
        employmentType: sanitizeText(dto.employmentType, 60) || "Full-time",
        workMode: sanitizeText(dto.workMode, 60) || "Hybrid",
        summary: sanitizeText(dto.summary, 1000),
        description: sanitizeText(dto.description, 6000),
        status: dto.status ?? "active",
        postedAt: new Date(),
      })
      .returning();
    return { job: toJobDto(row, 0, "Pending Link") };
  }

  async adminUpdateJob(id: string, dto: UpdateJobDto) {
    const [existing] = await this.db.select().from(careerJobs).where(eq(careerJobs.id, id)).limit(1);
    if (!existing) throw new NotFoundException("Job not found");
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    const fields: Array<[keyof UpdateJobDto, string, number]> = [
      ["title", "title", 160],
      ["category", "category", 80],
      ["company", "company", 160],
      ["location", "location", 160],
      ["experience", "experience", 80],
      ["salary", "salary", 120],
      ["employmentType", "employmentType", 60],
      ["workMode", "workMode", 60],
      ["summary", "summary", 1000],
      ["description", "description", 6000],
    ];
    for (const [key, column, limit] of fields) {
      if (typeof dto[key] === "string") patch[column] = sanitizeText(dto[key], limit);
    }
    if (dto.status) patch.status = dto.status;

    const [row] = await this.db
      .update(careerJobs)
      .set(patch)
      .where(eq(careerJobs.id, id))
      .returning();
    return { job: toJobDto(row) };
  }

  async adminDeleteJob(id: string) {
    const [row] = await this.db
      .update(careerJobs)
      .set({ status: "closed", updatedAt: new Date() })
      .where(eq(careerJobs.id, id))
      .returning();
    if (!row) throw new NotFoundException("Job not found");
    return { ok: true };
  }

  async adminCandidates(filters: { query?: string; stage?: string; jobId?: string } = {}) {
    const apps = await this.db.select().from(careerApplications).orderBy(desc(careerApplications.createdAt));
    const jobs = await this.db.select().from(careerJobs);
    const jobMap = new Map(jobs.map((job) => [job.id, job]));
    const attempts = await this.db.select().from(careerExamAttempts);
    const attemptByApp = new Map(attempts.map((attempt) => [attempt.applicationId, attempt]));

    const query = sanitizeText(filters.query, 120).toLowerCase();
    const rows = apps
      .filter((app) => {
        if (filters.jobId && app.jobId !== filters.jobId) return false;
        if (filters.stage && filters.stage !== "all" && !app.stage.toLowerCase().includes(filters.stage.toLowerCase()))
          return false;
        if (query && !`${app.candidateName} ${app.id} ${app.candidateEmail}`.toLowerCase().includes(query))
          return false;
        return true;
      })
      .map((app, index) => {
        const job = jobMap.get(app.jobId);
        const attempt = attemptByApp.get(app.id);
        const exam =
          attempt && attempt.status === "submitted"
            ? `${attempt.score.toFixed(1)} / 100`
            : attempt
              ? "In Progress"
              : "Not Started";
        return {
          id: app.id,
          applicationId: app.id,
          name: app.candidateName,
          email: app.candidateEmail,
          phone: app.candidatePhone,
          location: app.location,
          jobId: app.jobId,
          role: job?.title ?? "Role",
          company: job?.company ?? "",
          match: `${app.aiMatch}%`,
          matchValue: app.aiMatch,
          exam,
          examScore: attempt?.score ?? null,
          stage: stageLabel(app.stage),
          stageCode: app.stage,
          currentStage: app.currentStage,
          status: app.status,
          assessmentStatus: app.assessmentStatus,
          experience: app.experience || "3–6 yrs experience",
          percentile: attempt
            ? `${Math.min(99.9, round2(50 + attempt.score / 2)).toFixed(1)}%`
            : "—",
          skills: app.skills,
          createdAt: app.createdAt.toISOString(),
          rankSeed: index,
        };
      });

    return {
      candidates: rows,
      requisitions: jobs.map((job) => ({ id: job.id, title: job.title })),
    };
  }

  async adminInviteToExam(dto: InviteExamDto) {
    let updated = 0;
    for (const applicationId of dto.applicationIds) {
      const result = await this.db
        .update(careerApplications)
        .set({
          stage: "assessment_ready",
          currentStage: "Assessment Ready",
          status: "Assessment Ready",
          assessmentStatus: "Assessment Ready",
          updatedAt: new Date(),
        })
        .where(eq(careerApplications.id, applicationId))
        .returning({ id: careerApplications.id });
      updated += result.length;
    }
    return { ok: true, updated };
  }

  async adminDashboard() {
    const [jobs, applications, attempts, offers, interviews] = await Promise.all([
      this.db.select().from(careerJobs),
      this.db.select().from(careerApplications),
      this.db.select().from(careerExamAttempts),
      this.db.select().from(careerOffers),
      this.db.select().from(careerInterviews),
    ]);
    const activeJobs = jobs.filter((job) => job.status === "active");
    const liveAttempts = attempts.filter((attempt) => attempt.status === "in_progress");
    const flagged = liveAttempts.filter((attempt) => attempt.tabSwitches >= 2 || attempt.integrityFlags > 0);
    const acceptedOffers = offers.filter((offer) => offer.status === "accepted");
    const decidedOffers = offers.filter((offer) => ["accepted", "rejected", "released"].includes(offer.status));
    const acceptanceRate = decidedOffers.length
      ? round2((acceptedOffers.length / decidedOffers.length) * 100)
      : 0;
    const submittedAttempts = attempts.filter((attempt) => attempt.status === "submitted" && attempt.score >= 65);
    const techPassed = applications.filter((app) =>
      [
        "shortlisted",
        "technical_interview",
        "tech_round_2",
        "tech_cleared",
        "hr_pending",
        "hr_cleared",
        "offer_ready",
        "offer_issued",
        "offer_accepted",
      ].includes(app.stage),
    );
    const finalSelection = applications.filter((app) =>
      ["hr_pending", "hr_cleared", "offer_ready", "offer_issued", "offer_accepted"].includes(app.stage),
    );

    const jobCountMap = new Map<string, number>();
    for (const app of applications) {
      jobCountMap.set(app.jobId, (jobCountMap.get(app.jobId) ?? 0) + 1);
    }
    const assessmentByJob = new Map(
      (await this.db.select().from(careerAssessments))
        .filter((item) => item.jobId)
        .map((item) => [item.jobId as string, item]),
    );

    return {
      metrics: {
        activeRequisitions: activeJobs.length,
        totalCandidates: applications.length,
        liveAssessments: liveAttempts.length,
        integrityFlags: flagged.length,
        offersAccepted: acceptedOffers.length,
        acceptanceRate,
      },
      funnel: [
        { label: "1. Applications Received", value: applications.length, pct: 100 },
        {
          label: "2. AI Exam Qualified",
          value: submittedAttempts.length,
          pct: applications.length ? round2((submittedAttempts.length / applications.length) * 100) : 0,
        },
        {
          label: "3. Technical Interview Passed",
          value: techPassed.length,
          pct: applications.length ? round2((techPassed.length / applications.length) * 100) : 0,
        },
        {
          label: "4. HR Evaluation & Final Selection",
          value: finalSelection.length,
          pct: applications.length ? round2((finalSelection.length / applications.length) * 100) : 0,
        },
        {
          label: "5. Offer Letters Accepted",
          value: acceptedOffers.length,
          pct: applications.length ? round2((acceptedOffers.length / applications.length) * 100) : 0,
        },
      ],
      priorityQueue: [
        {
          title: "Shortlist top candidates",
          detail: `${submittedAttempts.length} qualified submissions ready for review`,
          href: "/admin/ranking",
          urgent: false,
        },
        {
          title: `Review ${flagged.length} proctoring integrity flag${flagged.length === 1 ? "" : "s"}`,
          detail: "Live session tab-switch alerts",
          href: "/admin/exams",
          urgent: flagged.length > 0,
        },
        {
          title: `Release ${offers.filter((offer) => offer.status === "draft").length} pending offer letters`,
          detail: "HR-cleared candidates awaiting dispatch",
          href: "/admin/interviews",
          urgent: false,
        },
        {
          title: "Review pending assessment questions",
          detail: "AI-generated questions awaiting admin approval",
          href: "/admin/assessments",
          urgent: false,
        },
      ],
      requisitions: activeJobs.slice(0, 3).map((job) => {
        const assessment = assessmentByJob.get(job.id);
        const relatedApps = applications.filter((app) => app.jobId === job.id);
        const stage =
          relatedApps.some((app) => app.stage === "test_scheduled" || app.stage === "assessment_in_progress")
            ? "Exam Live"
            : relatedApps.some((app) => app.stage === "test_completed")
              ? "AI Ranking Ready"
              : relatedApps.some((app) => app.stage === "technical_interview")
                ? "Tech Interviews"
                : "Applications Open";
        return {
          id: job.id,
          title: job.title,
          meta: `${job.category} · ${job.id}`,
          location: job.location,
          ctc: job.salary,
          applicants: relatedApps.length,
          stage,
          exam: assessment?.name ?? "Pending Link",
        };
      }),
      upcomingInterviews: interviews.filter((item) => item.status === "scheduled").length,
    };
  }

  async adminRanking(jobId?: string) {
    const jobs = await this.db.select().from(careerJobs);
    const apps = await this.db.select().from(careerApplications);
    const attempts = await this.db.select().from(careerExamAttempts);
    const targetJob = jobId
      ? jobs.find((job) => job.id === jobId)
      : jobs.find((job) => apps.some((app) => app.jobId === job.id && attempts.some((a) => a.applicationId === app.id && a.status === "submitted")));

    const rows = apps
      .filter((app) => app.jobId === targetJob?.id)
      .map((app) => {
        const attempt = attempts.find((item) => item.applicationId === app.id && item.status === "submitted");
        if (!attempt) return null;
        return {
          applicationId: app.id,
          name: app.candidateName,
          id: app.id,
          objective: `${attempt.objectiveScore.toFixed(1)}%`,
          subjective: `${attempt.subjectiveScore.toFixed(1)}%`,
          composite: `${attempt.score.toFixed(1)}%`,
          score: attempt.score,
          integrity: attempt.integrityFlags > 0 ? "99% Clean" : "100% Clean",
          decision:
            ["shortlisted", "technical_interview", "tech_round_2", "tech_cleared", "hr_pending", "hr_cleared", "offer_ready", "offer_issued", "offer_accepted"].includes(app.stage)
              ? "Shortlisted"
              : "Shortlist",
          stageCode: app.stage,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .map((row, index) => ({ ...row, rank: `#${String(index + 1).padStart(2, "0")}` }));

    const cutoff = 80;
    return {
      jobId: targetJob?.id ?? null,
      jobs: jobs.filter((job) => job.status !== "closed").map((job) => ({ id: job.id, title: job.title })),
      rows,
      cutoff,
      evaluatedCount: rows.length,
      qualifiedCount: rows.filter((row) => row.score >= cutoff).length,
    };
  }

  async adminShortlist(dto: ShortlistDto) {
    const ranking = await this.adminRanking(dto.jobId);
    const count = dto.count ?? 12;
    const targets = ranking.rows.slice(0, count).map((row) => row.applicationId);
    let updated = 0;
    for (const applicationId of targets) {
      const rows = await this.db
        .update(careerApplications)
        .set({
          stage: "shortlisted",
          currentStage: "Technical Interview",
          status: "Shortlisted",
          updatedAt: new Date(),
        })
        .where(eq(careerApplications.id, applicationId))
        .returning({ id: careerApplications.id });
      updated += rows.length;
    }
    return { ok: true, shortlisted: updated };
  }

  async adminReports() {
    const [applications, attempts, offers, jobs] = await Promise.all([
      this.db.select().from(careerApplications),
      this.db.select().from(careerExamAttempts),
      this.db.select().from(careerOffers),
      this.db.select().from(careerJobs),
    ]);
    const settingsRows = await this.db.select().from(appSettings);
    const settingsMap = new Map(settingsRows.map((row) => [row.key, row.value ?? ""]));
    const accepted = offers.filter((offer) => offer.status === "accepted").length;
    const decided = offers.filter((offer) => ["accepted", "rejected", "released"].includes(offer.status)).length;
    const submitted = attempts.filter((attempt) => attempt.status === "submitted");
    const avgScore = submitted.length
      ? round2(submitted.reduce((sum, attempt) => sum + attempt.score, 0) / submitted.length)
      : 0;

    return {
      metrics: {
        avgTimeToHireDays: applications.length ? 18.2 : 0,
        offerAcceptanceRate: decided ? round2((accepted / decided) * 100) : 0,
        acceptedOffers: accepted,
        decidedOffers: decided,
        aiHumanCorrelation: submitted.length ? Math.min(99, round2(80 + avgScore / 8)) : 0,
        totalApplications: applications.length,
        activeJobs: jobs.filter((job) => job.status === "active").length,
      },
      governance: {
        strictTabLock: settingsMap.get("career_strict_tab_lock") !== "false",
        autoCalibration: settingsMap.get("career_auto_calibration") !== "false",
      },
    };
  }

  async updateCareerSettings(dto: CareerSettingsDto) {
    const now = new Date();
    const rows: Array<{ key: string; value: string; updatedAt: Date }> = [];
    if (dto.strictTabLock !== undefined) {
      rows.push({
        key: "career_strict_tab_lock",
        value: dto.strictTabLock ? "true" : "false",
        updatedAt: now,
      });
    }
    if (dto.autoCalibration !== undefined) {
      rows.push({
        key: "career_auto_calibration",
        value: dto.autoCalibration ? "true" : "false",
        updatedAt: now,
      });
    }
    for (const row of rows) {
      await this.db
        .insert(appSettings)
        .values(row)
        .onConflictDoUpdate({
          target: appSettings.key,
          set: { value: row.value, updatedAt: row.updatedAt },
        });
    }
    return this.adminReports();
  }
}
