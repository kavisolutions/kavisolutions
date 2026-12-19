import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, desc, eq, gte, notLike } from "drizzle-orm";

import type { SessionUser } from "@/auth/auth.types";
import { DATABASE } from "@/db/drizzle/drizzle.module";
import type { Database } from "@/db/drizzle/drizzle.client";
import {
  careerApplications,
  careerAssessments,
  careerCandidateProfiles,
  careerExamAttempts,
  careerExamBookings,
  careerExamSlots,
  careerJobs,
  careerQuestions,
  type CareerApplicationRow,
  type CareerAssessmentRow,
  type CareerExamAttemptRow,
  type CareerQuestionRow,
} from "@/db/drizzle/schema";
import { sanitizeText } from "@/_shared/text";
import { uuid } from "@/_shared/team-helpers";
import { formatDateTime, round2 } from "@/modules/career/career.constants";
import type {
  BookSlotDto,
  GenerateAssessmentDto,
  SaveAttemptDto,
  StartExamDto,
  SubmitAttemptDto,
  UpdateQuestionDto,
} from "@/modules/career/dto/career.dto";

import { CareerQuestionAiService } from "@/modules/career/career-question-ai.service";

const optionText = (value: unknown, options: string[]): string => {
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    if (/^\d+$/.test(value)) return value;
    const index = options.indexOf(value);
    return index >= 0 ? String(index) : value;
  }
  return "";
};

const normalizeMulti = (value: unknown, options: string[]): number[] => {
  const source = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  const indices = source
    .map((item) => {
      if (typeof item === "number") return item;
      if (typeof item === "string") {
        if (/^\d+$/.test(item)) return Number(item);
        return options.indexOf(item);
      }
      return -1;
    })
    .filter((index) => index >= 0);
  return Array.from(new Set(indices)).sort((a, b) => a - b);
};

const parseMultiKey = (answerKey: string): number[] => {
  try {
    const parsed = JSON.parse(answerKey);
    if (Array.isArray(parsed)) return parsed.map(Number).sort((a, b) => a - b);
  } catch {
    // fall through
  }
  return answerKey
    .split(",")
    .map((part) => Number(part.trim()))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
};

@Injectable()
export class CareerAssessmentsService {
  private readonly logger = new Logger(CareerAssessmentsService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly questionAi: CareerQuestionAiService,
  ) {}

  private async applicationForUser(user: SessionUser, applicationId: string): Promise<CareerApplicationRow> {
    const [app] = await this.db
      .select()
      .from(careerApplications)
      .where(eq(careerApplications.id, applicationId))
      .limit(1);
    if (!app) throw new NotFoundException("Application not found");
    const email = user.email.trim().toLowerCase();
    if (app.userId !== user.id && app.candidateEmail.trim().toLowerCase() !== email) {
      throw new ForbiddenException("Not your application");
    }
    return app;
  }

  private async assessmentForJob(jobId: string): Promise<CareerAssessmentRow> {
    const [assessment] = await this.db
      .select()
      .from(careerAssessments)
      .where(
        and(
          eq(careerAssessments.jobId, jobId),
          notLike(careerAssessments.id, "assess-cand-%"),
        ),
      )
      .orderBy(desc(careerAssessments.updatedAt))
      .limit(1);
    if (!assessment) throw new NotFoundException("No assessment is configured for this role");
    return assessment;
  }

  /* Build (or reuse) a candidate-specific assessment from the role JD and the
     candidate's resume/profile. Stored under a deterministic per-application
     assessment id so scoring/attempts work unchanged; excluded from admin
     studio lists and the base job assessment lookup. */
  private async personalizedAssessment(
    app: CareerApplicationRow,
    base: CareerAssessmentRow,
  ): Promise<{ assessment: CareerAssessmentRow; questions: CareerQuestionRow[] }> {
    const id = `assess-cand-${app.id}`;
    const [existing] = await this.db
      .select()
      .from(careerAssessments)
      .where(eq(careerAssessments.id, id))
      .limit(1);
    const [job] = await this.db
      .select()
      .from(careerJobs)
      .where(eq(careerJobs.id, app.jobId))
      .limit(1);
    const [profile] = await this.db
      .select()
      .from(careerCandidateProfiles)
      .where(eq(careerCandidateProfiles.email, app.candidateEmail.trim().toLowerCase()))
      .limit(1);
    const profileFresh =
      !profile || !existing || profile.updatedAt.getTime() <= existing.updatedAt.getTime();
    if (
      existing &&
      profileFresh &&
      existing.updatedAt.getTime() >= base.updatedAt.getTime()
    ) {
      const rows = await this.db
        .select()
        .from(careerQuestions)
        .where(eq(careerQuestions.assessmentId, id))
        .orderBy(asc(careerQuestions.orderIndex));
      if (rows.length > 0) return { assessment: existing, questions: rows };
    }

    const generation = await this.questionAi.generate({
      jobTitle: job?.title ?? "Role",
      jobCategory: job?.category,
      difficulty: `${base.name} · JD + resume calibrated`,
      jobDescription: job?.description,
      jobSummary: job?.summary,
      jobExperience: job?.experience,
      jobWorkMode: job?.workMode,
      candidate: {
        name: profile?.fullName || app.candidateName,
        skills: profile?.skills?.length ? profile.skills : app.skills ?? [],
        experience: profile?.experience || app.experience,
        qualification: profile?.qualification,
        college: profile?.college,
        currentCompany: profile?.currentCompany,
        designation: profile?.designation,
        keyProjects: profile?.keyProjects,
        certifications: profile?.certifications,
        resumeName: profile?.resumeName,
        resumeText: profile?.resumeText,
      },
    });

    const generated = generation.questions;
    const now = new Date();
    const values = {
      id,
      jobId: app.jobId,
      name: `Personalized — ${app.candidateName || job?.title || "Candidate"}`,
      title: `${job?.title ?? "Role"} — Personalized Technical Assessment`,
      durationMinutes: base.durationMinutes,
      totalQuestions: generated.length,
      maxMarks: base.maxMarks,
      passingMarks: base.passingMarks,
      status: "published",
      updatedAt: now,
    };
    const [assessment] = await this.db
      .insert(careerAssessments)
      .values(values)
      .onConflictDoUpdate({
        target: careerAssessments.id,
        set: {
          name: values.name,
          title: values.title,
          durationMinutes: values.durationMinutes,
          totalQuestions: values.totalQuestions,
          maxMarks: values.maxMarks,
          passingMarks: values.passingMarks,
          status: values.status,
          updatedAt: now,
        },
      })
      .returning();

    await this.db.delete(careerQuestions).where(eq(careerQuestions.assessmentId, id));
    const inserted = await this.db
      .insert(careerQuestions)
      .values(
        generated.map((question, index) => ({
          id: `${id}-q${String(index + 1).padStart(2, "0")}`,
          assessmentId: id,
          orderIndex: index + 1,
          type: question.type,
          category: question.category,
          prompt: question.prompt,
          options: question.options,
          answerKey: question.answerKey,
          explanation: question.explanation,
          marks: question.marks,
          status: question.status,
        })),
      )
      .returning();

    this.logger.log(
      `Personalized assessment ${id} generated via ${generation.generator.provider}/${generation.generator.model}` +
        `${generation.generator.fallback ? " (template fallback)" : ""}: ${inserted.length} questions`,
    );
    return { assessment, questions: inserted };
  }

  /* ------------------------------ admin studio ---------------------------- */

  async listAssessments() {
    const assessments = (
      await this.db
        .select()
        .from(careerAssessments)
        .orderBy(desc(careerAssessments.updatedAt))
    ).filter((assessment) => !assessment.id.startsWith("assess-cand-"));
    const jobs = await this.db.select().from(careerJobs);
    const jobMap = new Map(jobs.map((job) => [job.id, job]));
    const questions = await this.db.select().from(careerQuestions);

    return {
      assessments: assessments.map((assessment) => {
        const rows = questions.filter((question) => question.assessmentId === assessment.id);
        return {
          id: assessment.id,
          jobId: assessment.jobId,
          jobTitle: assessment.jobId ? jobMap.get(assessment.jobId)?.title ?? "" : "",
          name: assessment.name,
          title: assessment.title,
          durationMinutes: assessment.durationMinutes,
          totalQuestions: rows.length || assessment.totalQuestions,
          maxMarks: assessment.maxMarks,
          passingMarks: assessment.passingMarks,
          status: assessment.status,
          approvedCount: rows.filter((row) => row.status === "approved").length,
          pendingCount: rows.filter((row) => row.status === "pending_review").length,
          updatedAt: assessment.updatedAt.toISOString(),
        };
      }),
    };
  }

  async getAssessment(id: string) {
    const [assessment] = await this.db
      .select()
      .from(careerAssessments)
      .where(eq(careerAssessments.id, id))
      .limit(1);
    if (!assessment) throw new NotFoundException("Assessment not found");
    const questions = await this.db
      .select()
      .from(careerQuestions)
      .where(eq(careerQuestions.assessmentId, id))
      .orderBy(asc(careerQuestions.orderIndex));
    return {
      assessment: {
        ...assessment,
        createdAt: assessment.createdAt.toISOString(),
        updatedAt: assessment.updatedAt.toISOString(),
      },
      questions: questions.map((question) => ({
        ...question,
        createdAt: question.createdAt.toISOString(),
        updatedAt: question.updatedAt.toISOString(),
      })),
    };
  }

  async generateAssessment(dto: GenerateAssessmentDto) {
    let job:
      | {
          id: string;
          title: string;
          category: string;
          description: string;
          summary: string;
          experience: string;
          workMode: string;
        }
      | undefined;
    if (dto.jobId) {
      const [row] = await this.db.select().from(careerJobs).where(eq(careerJobs.id, dto.jobId)).limit(1);
      if (!row) throw new NotFoundException("Job not found");
      job = {
        id: row.id,
        title: row.title,
        category: row.category,
        description: row.description,
        summary: row.summary,
        experience: row.experience,
        workMode: row.workMode,
      };
    } else {
      const [row] = await this.db
        .select()
        .from(careerJobs)
        .where(eq(careerJobs.status, "active"))
        .orderBy(desc(careerJobs.postedAt))
        .limit(1);
      if (!row) throw new BadRequestException("Create a job requisition first");
      job = {
        id: row.id,
        title: row.title,
        category: row.category,
        description: row.description,
        summary: row.summary,
        experience: row.experience,
        workMode: row.workMode,
      };
    }

    let assessment: CareerAssessmentRow | undefined;
    if (dto.assessmentId) {
      const [row] = await this.db
        .select()
        .from(careerAssessments)
        .where(eq(careerAssessments.id, dto.assessmentId))
        .limit(1);
      if (!row) throw new NotFoundException("Assessment not found");
      assessment = row;
    } else {
      const [existing] = await this.db
        .select()
        .from(careerAssessments)
        .where(eq(careerAssessments.jobId, job.id))
        .orderBy(desc(careerAssessments.updatedAt))
        .limit(1);
      assessment = existing;
    }

    const name = sanitizeText(dto.name, 160) || assessment?.name || `${job.title.slice(0, 24)} Set A`;
    const now = new Date();
    if (assessment) {
      const [updated] = await this.db
        .update(careerAssessments)
        .set({
          jobId: job.id,
          name,
          title: `${job.title} — Technical Assessment`,
          durationMinutes: 45,
          totalQuestions: 30,
          maxMarks: 100,
          passingMarks: 65,
          status: "draft",
          updatedAt: now,
        })
        .where(eq(careerAssessments.id, assessment.id))
        .returning();
      assessment = updated;
      await this.db.delete(careerQuestions).where(eq(careerQuestions.assessmentId, assessment.id));
    } else {
      const [created] = await this.db
        .insert(careerAssessments)
        .values({
          id: uuid(),
          jobId: job.id,
          name,
          title: `${job.title} — Technical Assessment`,
          durationMinutes: 45,
          totalQuestions: 30,
          maxMarks: 100,
          passingMarks: 65,
          status: "draft",
        })
        .returning();
      assessment = created;
    }

    const generation = await this.questionAi.generate({
      jobTitle: job.title,
      jobCategory: job.category,
      difficulty: dto.difficulty,
      jobDescription: job.description,
      jobSummary: job.summary,
      jobExperience: job.experience,
      jobWorkMode: job.workMode,
    });
    const generated = generation.questions;
    const inserted = await this.db
      .insert(careerQuestions)
      .values(
        generated.map((question, index) => ({
          id: uuid(),
          assessmentId: assessment!.id,
          orderIndex: index + 1,
          type: question.type,
          category: question.category,
          prompt: question.prompt,
          options: question.options,
          answerKey: question.answerKey,
          explanation: question.explanation,
          marks: question.marks,
          status: question.status,
        })),
      )
      .returning();

    return {
      assessment: {
        ...assessment,
        createdAt: assessment.createdAt.toISOString(),
        updatedAt: assessment.updatedAt.toISOString(),
      },
      questions: inserted.map((question) => ({
        ...question,
        createdAt: question.createdAt.toISOString(),
        updatedAt: question.updatedAt.toISOString(),
      })),
      generated: inserted.length,
      generator: generation.generator,
    };
  }

  async updateQuestion(questionId: string, dto: UpdateQuestionDto) {
    const [existing] = await this.db
      .select()
      .from(careerQuestions)
      .where(eq(careerQuestions.id, questionId))
      .limit(1);
    if (!existing) throw new NotFoundException("Question not found");

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (dto.status) patch.status = dto.status;
    if (dto.prompt !== undefined) patch.prompt = sanitizeText(dto.prompt, 4000);
    if (dto.options !== undefined) patch.options = dto.options.map((item) => sanitizeText(item, 500));
    if (dto.answerKey !== undefined) patch.answerKey = sanitizeText(dto.answerKey, 1000);
    if (dto.explanation !== undefined) patch.explanation = sanitizeText(dto.explanation, 2000);
    if (dto.category !== undefined) patch.category = sanitizeText(dto.category, 120);
    if (dto.marks !== undefined) patch.marks = dto.marks;

    const [row] = await this.db
      .update(careerQuestions)
      .set(patch)
      .where(eq(careerQuestions.id, questionId))
      .returning();
    return {
      question: {
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      },
    };
  }

  async regenerateQuestion(questionId: string) {
    const [existing] = await this.db
      .select()
      .from(careerQuestions)
      .where(eq(careerQuestions.id, questionId))
      .limit(1);
    if (!existing) throw new NotFoundException("Question not found");
    const [row] = await this.db
      .update(careerQuestions)
      .set({
        status: "pending_review",
        updatedAt: new Date(),
      })
      .where(eq(careerQuestions.id, questionId))
      .returning();
    return { question: row };
  }

  async publishAssessment(id: string) {
    const [assessment] = await this.db
      .select()
      .from(careerAssessments)
      .where(eq(careerAssessments.id, id))
      .limit(1);
    if (!assessment) throw new NotFoundException("Assessment not found");
    const questions = await this.db
      .select()
      .from(careerQuestions)
      .where(eq(careerQuestions.assessmentId, id));
    if (questions.length === 0) throw new BadRequestException("Generate questions before publishing");
    const pending = questions.filter((question) => question.status === "pending_review").length;
    if (pending > 0) {
      throw new BadRequestException(`${pending} question${pending === 1 ? "" : "s"} still need review`);
    }
    const [row] = await this.db
      .update(careerAssessments)
      .set({ status: "published", updatedAt: new Date() })
      .where(eq(careerAssessments.id, id))
      .returning();
    return { assessment: row };
  }

  /* --------------------------- candidate exam flow ------------------------ */

  async listSlots(user: SessionUser, applicationId?: string, assessmentId?: string) {
    let resolvedAssessmentId = assessmentId;
    if (!resolvedAssessmentId && applicationId) {
      const app = await this.applicationForUser(user, applicationId);
      const assessment = await this.assessmentForJob(app.jobId);
      resolvedAssessmentId = assessment.id;
    }
    if (!resolvedAssessmentId) throw new BadRequestException("applicationId or assessmentId is required");

    const [assessment] = await this.db
      .select()
      .from(careerAssessments)
      .where(eq(careerAssessments.id, resolvedAssessmentId))
      .limit(1);
    if (!assessment) throw new NotFoundException("Assessment not found");

    const now = Date.now();
    const slots = await this.db
      .select()
      .from(careerExamSlots)
      .where(
        and(
          eq(careerExamSlots.assessmentId, resolvedAssessmentId),
          gte(careerExamSlots.endAt, new Date(now)),
        ),
      )
      .orderBy(asc(careerExamSlots.startAt));

    const bookings = applicationId
      ? await this.db
          .select()
          .from(careerExamBookings)
          .where(and(eq(careerExamBookings.applicationId, applicationId), eq(careerExamBookings.status, "booked")))
      : [];
    return {
      assessment: {
        id: assessment.id,
        name: assessment.name,
        title: assessment.title,
        durationMinutes: assessment.durationMinutes,
        totalQuestions: assessment.totalQuestions,
        maxMarks: assessment.maxMarks,
        passingMarks: assessment.passingMarks,
        status: assessment.status,
      },
      bookedSlotId: bookings[0]?.slotId ?? null,
      slots: slots.map((slot) => {
        const remaining = Math.max(0, slot.capacity - slot.bookedCount);
        const isLive = slot.startAt.getTime() <= now && slot.endAt.getTime() >= now;
        const status =
          isLive
            ? "Active Now"
            : remaining === 0
              ? "Full"
              : remaining <= 8
                ? "Filling fast"
                : "Open";
        return {
          id: slot.id,
          assessmentId: slot.assessmentId,
          startAt: slot.startAt.toISOString(),
          endAt: slot.endAt.toISOString(),
          date: slot.startAt.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          }),
          time: `${slot.startAt.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
          })} – ${slot.endAt.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
          })} IST`,
          capacity: slot.capacity,
          bookedCount: slot.bookedCount,
          remaining,
          status,
        };
      }),
    };
  }

  async bookInstantSlot(user: SessionUser, applicationId: string) {
    const app = await this.applicationForUser(user, applicationId);
    const assessment = await this.assessmentForJob(app.jobId);
    const [existingAttempt] = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.applicationId, app.id))
      .limit(1);
    if (existingAttempt?.status === "submitted") {
      throw new ConflictException("This examination has already been submitted");
    }

    const now = new Date();
    const duration = Math.max(assessment.durationMinutes ?? 45, 15);
    const slotId = `instant-${assessment.id}-${now.getTime()}`;
    await this.db.insert(careerExamSlots).values({
      id: slotId,
      assessmentId: assessment.id,
      startAt: now,
      endAt: new Date(now.getTime() + (duration + 15) * 60_000),
      capacity: 30,
      bookedCount: 0,
      status: "open",
    });

    return this.bookSlot(user, { applicationId: app.id, slotId });
  }

  async bookSlot(user: SessionUser, dto: BookSlotDto) {
    const app = await this.applicationForUser(user, dto.applicationId);
    const assessment = await this.assessmentForJob(app.jobId);
    const [slot] = await this.db
      .select()
      .from(careerExamSlots)
      .where(eq(careerExamSlots.id, dto.slotId))
      .limit(1);
    if (!slot || slot.assessmentId !== assessment.id) throw new NotFoundException("Slot not found");
    if (slot.status === "cancelled") throw new BadRequestException("Slot is no longer available");

    const [existing] = await this.db
      .select()
      .from(careerExamBookings)
      .where(eq(careerExamBookings.applicationId, app.id))
      .limit(1);

    if (existing?.slotId === slot.id && existing.status === "booked") {
      return { booking: existing, slot };
    }

    if (slot.bookedCount >= slot.capacity) throw new ConflictException("Slot is full");

    if (existing) {
      if (existing.status === "booked" && existing.slotId !== slot.id) {
        const [oldSlot] = await this.db
          .select()
          .from(careerExamSlots)
          .where(eq(careerExamSlots.id, existing.slotId))
          .limit(1);
        if (oldSlot) {
          await this.db
            .update(careerExamSlots)
            .set({ bookedCount: Math.max(0, oldSlot.bookedCount - 1), updatedAt: new Date() })
            .where(eq(careerExamSlots.id, oldSlot.id));
        }
      }
      await this.db
        .update(careerExamBookings)
        .set({ slotId: slot.id, status: "booked", updatedAt: new Date() })
        .where(eq(careerExamBookings.id, existing.id));
      await this.db
        .update(careerExamSlots)
        .set({ bookedCount: slot.bookedCount + 1, updatedAt: new Date() })
        .where(eq(careerExamSlots.id, slot.id));
    } else {
      await this.db.insert(careerExamBookings).values({
        id: uuid(),
        applicationId: app.id,
        slotId: slot.id,
        userId: user.id,
        status: "booked",
      });
      await this.db
        .update(careerExamSlots)
        .set({ bookedCount: slot.bookedCount + 1, updatedAt: new Date() })
        .where(eq(careerExamSlots.id, slot.id));
    }

    await this.db
      .update(careerApplications)
      .set({
        stage: "test_scheduled",
        currentStage: "Slot Booking",
        status: "Test Scheduled",
        assessmentStatus: "Test Scheduled",
        updatedAt: new Date(),
      })
      .where(eq(careerApplications.id, app.id));

    /* Generate (or refresh) this candidate's JD + resume/skills tailored paper
       as soon as a scheduled or instant slot is booked, so the exam opens
       immediately with ready questions. A generation failure never cancels the
       booking; startExam retries lazily. */
    try {
      await this.personalizedAssessment(app, assessment);
    } catch (error) {
      this.logger.warn(
        `Personalised assessment generation after booking failed for ${app.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    const [booking] = await this.db
      .select()
      .from(careerExamBookings)
      .where(eq(careerExamBookings.applicationId, app.id))
      .limit(1);
    const [updatedSlot] = await this.db
      .select()
      .from(careerExamSlots)
      .where(eq(careerExamSlots.id, slot.id))
      .limit(1);
    return { booking, slot: updatedSlot };
  }

  private sanitizeQuestion(row: CareerQuestionRow) {
    return {
      id: row.id,
      orderIndex: row.orderIndex,
      type: row.type,
      category: row.category,
      prompt: row.prompt,
      options: row.options,
      marks: row.marks,
    };
  }

  private attemptPayload(attempt: CareerExamAttemptRow, questions: CareerQuestionRow[]) {
    const remainingSeconds = Math.max(0, Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000));
    return {
      attempt: {
        id: attempt.id,
        applicationId: attempt.applicationId,
        assessmentId: attempt.assessmentId,
        slotId: attempt.slotId,
        status: attempt.status,
        startedAt: attempt.startedAt.toISOString(),
        expiresAt: attempt.expiresAt.toISOString(),
        lastSavedAt: attempt.lastSavedAt?.toISOString() ?? null,
        answers: attempt.answers,
        markedForReview: attempt.markedForReview,
        currentQuestion: attempt.currentQuestion,
        tabSwitches: attempt.tabSwitches,
        integrityFlags: attempt.integrityFlags,
      },
      questions: questions.map((row) => this.sanitizeQuestion(row)),
      remainingSeconds,
    };
  }

  async startExam(user: SessionUser, dto: StartExamDto) {
    const app = await this.applicationForUser(user, dto.applicationId);
    const baseAssessment = await this.assessmentForJob(app.jobId);

    const [existing] = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.applicationId, app.id))
      .limit(1);

    if (existing?.status === "submitted") {
      throw new ConflictException("This examination has already been submitted");
    }

    const [booking] = await this.db
      .select()
      .from(careerExamBookings)
      .where(and(eq(careerExamBookings.applicationId, app.id), eq(careerExamBookings.status, "booked")))
      .limit(1);
    if (!booking) throw new BadRequestException("Book an examination slot first");

    let assessment: CareerAssessmentRow;
    let questions: CareerQuestionRow[];

    if (existing?.status === "in_progress") {
      const [attemptAssessment] = await this.db
        .select()
        .from(careerAssessments)
        .where(eq(careerAssessments.id, existing.assessmentId))
        .limit(1);
      if (!attemptAssessment) throw new NotFoundException("Assessment not found");
      assessment = attemptAssessment;
      questions = await this.db
        .select()
        .from(careerQuestions)
        .where(eq(careerQuestions.assessmentId, assessment.id))
        .orderBy(asc(careerQuestions.orderIndex));
    } else {
      /* Personalise the paper from the role JD + this candidate's resume,
         skills and profile; falls back to the job assessment bank if needed. */
      const resolved = await this.personalizedAssessment(app, baseAssessment);
      assessment = resolved.assessment;
      questions = resolved.questions;
    }

    if (questions.length === 0) throw new BadRequestException("Assessment has no questions yet");

    if (existing?.status === "in_progress") {
      return {
        ...this.attemptPayload(existing, questions),
        assessment: {
          id: assessment.id,
          name: assessment.name,
          title: assessment.title,
          durationMinutes: assessment.durationMinutes,
          totalQuestions: questions.length,
          maxMarks: assessment.maxMarks,
          passingMarks: assessment.passingMarks,
        },
      };
    }

    const startedAt = new Date();
    let attempt: CareerExamAttemptRow;
    try {
      const [created] = await this.db
        .insert(careerExamAttempts)
        .values({
          id: uuid(),
          applicationId: app.id,
          assessmentId: assessment.id,
          slotId: booking.slotId,
          userId: user.id,
          status: "in_progress",
          startedAt,
          expiresAt: new Date(startedAt.getTime() + assessment.durationMinutes * 60 * 1000),
          currentQuestion: 1,
        })
        .returning();
      attempt = created;
    } catch (error) {
      /* Two simultaneous start requests (e.g. React StrictMode in dev) race on
         the one-attempt-per-application constraint; return the winner instead
         of surfacing a 500. */
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "23505"
      ) {
        const [existingAttempt] = await this.db
          .select()
          .from(careerExamAttempts)
          .where(eq(careerExamAttempts.applicationId, app.id))
          .limit(1);
        if (existingAttempt) {
          return {
            ...this.attemptPayload(existingAttempt, questions),
            assessment: {
              id: assessment.id,
              name: assessment.name,
              title: assessment.title,
              durationMinutes: assessment.durationMinutes,
              totalQuestions: questions.length,
              maxMarks: assessment.maxMarks,
              passingMarks: assessment.passingMarks,
            },
          };
        }
      }
      throw error;
    }

    await this.db
      .update(careerApplications)
      .set({
        stage: "assessment_in_progress",
        currentStage: "Assessment In Progress",
        status: "Assessment In Progress",
        assessmentStatus: "In Progress",
        updatedAt: new Date(),
      })
      .where(eq(careerApplications.id, app.id));

    return {
      ...this.attemptPayload(attempt, questions),
      assessment: {
        id: assessment.id,
        name: assessment.name,
        title: assessment.title,
        durationMinutes: assessment.durationMinutes,
        totalQuestions: questions.length,
        maxMarks: assessment.maxMarks,
        passingMarks: assessment.passingMarks,
      },
    };
  }

  async saveAttempt(user: SessionUser, attemptId: string, dto: SaveAttemptDto) {
    const [attempt] = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.id, attemptId))
      .limit(1);
    if (!attempt) throw new NotFoundException("Attempt not found");
    await this.applicationForUser(user, attempt.applicationId);
    if (attempt.status !== "in_progress") throw new BadRequestException("Attempt is not active");
    if (attempt.expiresAt.getTime() < Date.now()) throw new BadRequestException("Examination time expired");

    const tabSwitches = dto.tabSwitches !== undefined ? Math.max(attempt.tabSwitches, dto.tabSwitches) : attempt.tabSwitches;
    const [updated] = await this.db
      .update(careerExamAttempts)
      .set({
        answers: dto.answers ?? attempt.answers,
        markedForReview: dto.markedForReview ?? attempt.markedForReview,
        currentQuestion: dto.currentQuestion ?? attempt.currentQuestion,
        tabSwitches,
        integrityFlags: tabSwitches >= 2 ? Math.max(attempt.integrityFlags, 1) : attempt.integrityFlags,
        lastSavedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(careerExamAttempts.id, attemptId))
      .returning();

    return {
      ok: true,
      savedAt: updated.lastSavedAt?.toISOString() ?? new Date().toISOString(),
      remainingSeconds: Math.max(0, Math.floor((updated.expiresAt.getTime() - Date.now()) / 1000)),
    };
  }

  async submitAttempt(user: SessionUser, attemptId: string, dto: SubmitAttemptDto) {
    const [attempt] = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.id, attemptId))
      .limit(1);
    if (!attempt) throw new NotFoundException("Attempt not found");
    const app = await this.applicationForUser(user, attempt.applicationId);
    if (attempt.status === "submitted") throw new ConflictException("Examination already submitted");
    if (attempt.status !== "in_progress") throw new BadRequestException("Attempt is not active");

    const questions = await this.db
      .select()
      .from(careerQuestions)
      .where(eq(careerQuestions.assessmentId, attempt.assessmentId))
      .orderBy(asc(careerQuestions.orderIndex));
    const answers = { ...attempt.answers, ...(dto.answers ?? {}) };
    const tabSwitches = dto.tabSwitches !== undefined ? Math.max(attempt.tabSwitches, dto.tabSwitches) : attempt.tabSwitches;

    let totalMarks = 0;
    let earnedMarks = 0;
    let objectiveTotal = 0;
    let objectiveEarned = 0;
    let subjectiveTotal = 0;
    let subjectiveEarned = 0;
    const categoryTotals = new Map<string, { total: number; earned: number }>();

    for (const question of questions) {
      totalMarks += question.marks;
      const category = categoryTotals.get(question.category) ?? { total: 0, earned: 0 };
      category.total += question.marks;

      const rawAnswer = answers[question.id];
      let earned = 0;
      if (question.type === "mcq") {
        objectiveTotal += question.marks;
        const selected = optionText(rawAnswer, question.options);
        if (selected === question.answerKey) earned = question.marks;
      } else if (question.type === "multi") {
        objectiveTotal += question.marks;
        const selected = normalizeMulti(rawAnswer, question.options);
        const expected = parseMultiKey(question.answerKey);
        if (selected.length === expected.length && selected.every((value, idx) => value === expected[idx])) {
          earned = question.marks;
        } else if (selected.some((value) => expected.includes(value))) {
          earned = Math.floor(question.marks / 2);
        }
      } else {
        subjectiveTotal += question.marks;
        const text = typeof rawAnswer === "string" ? rawAnswer.trim() : Array.isArray(rawAnswer) ? rawAnswer.join("\n").trim() : "";
        if (text.length >= 20) earned = question.marks;
        else if (text.length >= 8) earned = Math.round(question.marks * 0.6);
      }

      earnedMarks += earned;
      category.earned += earned;
      if (question.type === "mcq" || question.type === "multi") objectiveEarned += earned;
      else subjectiveEarned += earned;
      categoryTotals.set(question.category, category);
    }

    const percentage = totalMarks > 0 ? round2((earnedMarks / totalMarks) * 100) : 0;
    const objectiveScore = objectiveTotal > 0 ? round2((objectiveEarned / objectiveTotal) * 100) : 0;
    const subjectiveScore = subjectiveTotal > 0 ? round2((subjectiveEarned / subjectiveTotal) * 100) : 0;
    const breakdown = Array.from(categoryTotals.entries())
      .map(([label, value]) => ({
        label,
        score: value.total > 0 ? round2((value.earned / value.total) * 100) : 0,
      }))
      .sort((a, b) => b.score - a.score);
    const passed = percentage >= 65;
    const strengths =
      breakdown.filter((item) => item.score >= 80).slice(0, 2).map((item) => `${item.label}: ${item.score}% — clear command of core concepts.`);
    const improvements =
      breakdown.filter((item) => item.score < 80).slice(-2).map((item) => `${item.label}: ${item.score}% — strengthen with targeted practice.`);

    const [updated] = await this.db
      .update(careerExamAttempts)
      .set({
        status: "submitted",
        submittedAt: new Date(),
        answers,
        tabSwitches,
        integrityFlags: tabSwitches >= 2 ? Math.max(attempt.integrityFlags, 1) : attempt.integrityFlags,
        objectiveScore: Math.round(objectiveScore),
        subjectiveScore: Math.round(subjectiveScore),
        score: Math.round(percentage),
        maxScore: totalMarks,
        categoryBreakdown: breakdown,
        strengths: strengths.length > 0 ? strengths : ["Strong completion across core technical areas."],
        improvements: improvements.length > 0 ? improvements : ["Continue practicing advanced architecture trade-offs."],
        updatedAt: new Date(),
      })
      .where(eq(careerExamAttempts.id, attemptId))
      .returning();

    await this.db
      .update(careerApplications)
      .set({
        stage: passed ? "test_completed" : "rejected",
        currentStage: passed ? "Evaluation Pending" : "Not Shortlisted",
        status: passed ? "Test Completed" : "Rejected",
        assessmentStatus: passed ? `Passed (${Math.round(percentage)}%)` : `Failed (${Math.round(percentage)}%)`,
        updatedAt: new Date(),
      })
      .where(eq(careerApplications.id, app.id));

    return {
      attempt: {
        ...updated,
        startedAt: updated.startedAt.toISOString(),
        expiresAt: updated.expiresAt.toISOString(),
        submittedAt: updated.submittedAt?.toISOString() ?? null,
        lastSavedAt: updated.lastSavedAt?.toISOString() ?? null,
      },
      result: {
        applicationId: app.id,
        score: Math.round(percentage),
        maxScore: 100,
        percentage,
        objectiveScore: Math.round(objectiveScore),
        subjectiveScore: Math.round(subjectiveScore),
        passed,
        categoryBreakdown: breakdown,
        strengths: updated.strengths,
        improvements: updated.improvements,
      },
    };
  }

  async candidateResults(user: SessionUser, applicationId?: string) {
    const email = user.email.trim().toLowerCase();
    const allApps = await this.db.select().from(careerApplications);
    const owned = allApps.filter(
      (app) => app.userId === user.id || app.candidateEmail.trim().toLowerCase() === email,
    );
    if (applicationId) {
      const target = owned.find((app) => app.id === applicationId);
      if (!target) throw new ForbiddenException("Not your application");
    }
    const scoped = applicationId ? owned.filter((app) => app.id === applicationId) : owned;

    let targetApp: CareerApplicationRow | undefined;
    let attempt: CareerExamAttemptRow | undefined;
    for (const app of scoped) {
      const [row] = await this.db
        .select()
        .from(careerExamAttempts)
        .where(and(eq(careerExamAttempts.applicationId, app.id), eq(careerExamAttempts.status, "submitted")))
        .limit(1);
      if (row) {
        targetApp = app;
        attempt = row;
        break;
      }
    }
    if (!attempt || !targetApp) throw new NotFoundException("No completed assessment found");

    const [job] = await this.db.select().from(careerJobs).where(eq(careerJobs.id, targetApp.jobId)).limit(1);
    return {
      applicationId: targetApp.id,
      jobTitle: job?.title ?? "Assessment",
      company: job?.company ?? "",
      score: attempt.score,
      maxScore: 100,
      percentage: attempt.score,
      objectiveScore: attempt.objectiveScore,
      subjectiveScore: attempt.subjectiveScore,
      passed: attempt.score >= 65,
      status: attempt.score >= 65 ? "Shortlisted" : "Not Qualified",
      categoryBreakdown: attempt.categoryBreakdown,
      strengths: attempt.strengths,
      improvements: attempt.improvements,
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
    };
  }

  /* ------------------------------ exam ops -------------------------------- */

  async liveMonitoring() {
    const attempts = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.status, "in_progress"))
      .orderBy(desc(careerExamAttempts.startedAt));
    const apps = await this.db.select().from(careerApplications);
    const jobs = await this.db.select().from(careerJobs);
    const assessments = await this.db.select().from(careerAssessments);
    const appMap = new Map(apps.map((app) => [app.id, app]));
    const jobMap = new Map(jobs.map((job) => [job.id, job]));
    const assessmentMap = new Map(assessments.map((assessment) => [assessment.id, assessment]));
    const questionCounts = await this.db.select().from(careerQuestions);

    const rows = attempts.map((attempt) => {
      const app = appMap.get(attempt.applicationId);
      const job = app ? jobMap.get(app.jobId) : undefined;
      const assessment = assessmentMap.get(attempt.assessmentId);
      const totalQuestions = questionCounts.filter((question) => question.assessmentId === attempt.assessmentId).length || 30;
      const answered = Object.keys(attempt.answers).length;
      const timeLeft = Math.max(0, Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000));
      const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
      const secs = String(timeLeft % 60).padStart(2, "0");
      const flagged = attempt.tabSwitches >= 2 || attempt.integrityFlags > 0;
      return {
        id: attempt.id,
        applicationId: attempt.applicationId,
        name: app?.candidateName ?? "Candidate",
        examSet: assessment?.name ?? "Assessment",
        jobTitle: job?.title ?? "",
        progress: `${answered} / ${totalQuestions}`,
        time: `${mins}:${secs}`,
        status: flagged ? `${attempt.tabSwitches} Tab Switches` : "Verified · 0 Flags",
        flagged,
        warned: Boolean(attempt.lastWarningAt),
        tabSwitches: attempt.tabSwitches,
      };
    });

    return {
      summary: {
        active: rows.length,
        clean: rows.filter((row) => !row.flagged).length,
        warnings: rows.filter((row) => row.flagged).length,
      },
      rows,
      slots: await this.adminListSlots(),
    };
  }

  async adminListSlots() {
    const slots = await this.db.select().from(careerExamSlots).orderBy(asc(careerExamSlots.startAt));
    const assessments = await this.db.select().from(careerAssessments);
    const assessmentMap = new Map(assessments.map((assessment) => [assessment.id, assessment]));
    const now = Date.now();
    return slots.map((slot) => {
      const remaining = Math.max(0, slot.capacity - slot.bookedCount);
      const live = slot.startAt.getTime() <= now && slot.endAt.getTime() >= now;
      return {
        id: slot.id,
        assessmentId: slot.assessmentId,
        examName: assessmentMap.get(slot.assessmentId)?.name ?? "Assessment",
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
        dateLabel: formatDateTime(slot.startAt),
        capacity: slot.capacity,
        bookedCount: slot.bookedCount,
        remaining,
        status: live ? "Active Now" : remaining === 0 ? "Full" : "Open for Booking",
      };
    });
  }

  async warnAttempt(attemptId: string) {
    const [attempt] = await this.db
      .select()
      .from(careerExamAttempts)
      .where(eq(careerExamAttempts.id, attemptId))
      .limit(1);
    if (!attempt) throw new NotFoundException("Attempt not found");
    const [updated] = await this.db
      .update(careerExamAttempts)
      .set({
        lastWarningAt: new Date(),
        integrityFlags: attempt.integrityFlags + 1,
        updatedAt: new Date(),
      })
      .where(eq(careerExamAttempts.id, attemptId))
      .returning();
    return { ok: true, attempt: { id: updated.id, integrityFlags: updated.integrityFlags } };
  }
}
