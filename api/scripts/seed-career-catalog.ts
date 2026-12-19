/**
 * Seed the career catalog non-destructively (production-safe):
 * - active job requisitions (no deletes, no demo users, no applications)
 * - one published assessment per active job with a generated question set
 * - future IST exam slots for every published assessment
 *
 * Existing jobs/assessments/questions are left alone; missing rows are added.
 * Run: npm run db:seed:career:catalog
 */
import * as dotenv from "dotenv";

import { eq } from "drizzle-orm";

import { db, pool } from "@/db/drizzle/drizzle.client";
import {
  careerAssessments,
  careerExamSlots,
  careerJobs,
  careerQuestions,
} from "@/db/drizzle/schema";
import { buildCareerQuestionSet } from "@/modules/career/career-question-bank";

dotenv.config();

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const JOBS = [
  {
    id: "JOB-2026-401",
    slug: "ai-ml-solutions-architect",
    title: "AI/ML Solutions Architect",
    category: "Data Science & AI",
    company: "Kaveri Cloud Systems",
    location: "Bengaluru",
    experience: "3–6 yrs",
    salary: "₹22.0 LPA – ₹32.0 LPA",
    employmentType: "Full-time",
    workMode: "Hybrid",
    summary: "Design production RAG platforms and lead applied AI architecture for enterprise clients.",
    description:
      "Own end-to-end solution architecture for applied AI products: retrieval pipelines, evaluation harnesses, guardrails, and scalable inference on Kubernetes.",
    status: "active",
    postedAt: daysAgo(1),
  },
  {
    id: "JOB-2026-408",
    slug: "senior-backend-engineer-go",
    title: "Senior Backend Engineer (Go)",
    category: "Software Development",
    company: "FinEdge Technologies",
    location: "Hyderabad",
    experience: "4–7 yrs",
    salary: "₹24.0 LPA – ₹34.0 LPA",
    employmentType: "Full-time",
    workMode: "On-site",
    summary: "Build low-latency payment infrastructure in Go with strong reliability guarantees.",
    description:
      "Design idempotent APIs, distributed rate limiting, ledger consistency, and observability for high-volume financial systems.",
    status: "active",
    postedAt: daysAgo(2),
  },
  {
    id: "JOB-2026-420",
    slug: "product-designer-enterprise",
    title: "Product Designer — Enterprise",
    category: "Design & Creative",
    company: "Sahyadri Digital",
    location: "Pune",
    experience: "3–5 yrs",
    salary: "₹16.5 LPA – ₹23.0 LPA",
    employmentType: "Full-time",
    workMode: "Remote",
    summary: "Shape complex enterprise workflows, dashboards, and design systems.",
    description: "Partner with engineering and research to ship clear enterprise product experiences.",
    status: "active",
    postedAt: daysAgo(3),
  },
  {
    id: "JOB-2026-412",
    slug: "cloud-security-lead",
    title: "Cloud Security Lead",
    category: "IT & Networking",
    company: "Kaveri Cloud Systems",
    location: "Pune",
    experience: "5–8 yrs",
    salary: "₹22.0 LPA – ₹29.0 LPA",
    employmentType: "Full-time",
    workMode: "Hybrid",
    summary: "Lead zero-trust, Kubernetes security, and regulated-cloud assurance programmes.",
    description:
      "Own threat modelling, IAM architecture, policy-as-code, and incident readiness across multi-cloud estates.",
    status: "active",
    postedAt: daysAgo(5),
  },
  {
    id: "JOB-2026-425",
    slug: "staff-data-engineer",
    title: "Staff Data Engineer",
    category: "Data Science & AI",
    company: "FinEdge Technologies",
    location: "Bengaluru",
    experience: "5–8 yrs",
    salary: "₹28.0 LPA – ₹36.0 LPA",
    employmentType: "Full-time",
    workMode: "Hybrid",
    summary: "Own real-time and batch data platforms for financial analytics.",
    description: "Design resilient pipelines, quality checks, and cost-efficient warehouse models.",
    status: "active",
    postedAt: daysAgo(6),
  },
  {
    id: "JOB-2026-431",
    slug: "backend-systems-lead",
    title: "Backend Systems Lead",
    category: "Software Development",
    company: "Sahyadri Digital",
    location: "Pune",
    experience: "4–7 yrs",
    salary: "₹24.0 LPA – ₹32.0 LPA",
    employmentType: "Full-time",
    workMode: "On-site",
    summary: "Lead backend architecture across high-scale commerce and logistics platforms.",
    description: "Mentor senior engineers while staying hands-on with distributed systems design.",
    status: "active",
    postedAt: daysAgo(8),
  },
  {
    id: "JOB-2026-405",
    slug: "cloud-systems-lead",
    title: "Cloud Systems Lead",
    category: "Cloud & DevOps",
    company: "Kaveri Cloud Systems",
    location: "Bengaluru",
    experience: "5–8 yrs",
    salary: "₹25.0 LPA – ₹30.0 LPA",
    employmentType: "Full-time",
    workMode: "Hybrid",
    summary: "Lead cloud platform reliability, Kubernetes governance, and cost engineering.",
    description: "Own multi-region cloud infrastructure and platform engineering standards.",
    status: "active",
    postedAt: daysAgo(11),
  },
] as const;

/* Next 14 calendar days in IST, starting tomorrow; Sundays skipped. */
function upcomingIstDates(count = 14): string[] {
  const dates: string[] = [];
  const IST_OFFSET_MS = 330 * 60 * 1000;
  for (let offset = 1; dates.length < count && offset <= count + 7; offset += 1) {
    const shifted = new Date(Date.now() + IST_OFFSET_MS + offset * 86_400_000);
    const date = shifted.toISOString().slice(0, 10);
    const [year, month, day] = date.split("-").map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    if (weekday === 0) continue;
    dates.push(date);
  }
  return dates;
}

function questionRows(assessmentId: string, jobTitle: string) {
  return buildCareerQuestionSet(jobTitle).map((question, index) => ({
    id: `${assessmentId}-q${String(index + 1).padStart(2, "0")}`,
    assessmentId,
    orderIndex: index + 1,
    type: question.type,
    category: question.category,
    prompt: question.prompt,
    options: question.options,
    answerKey: question.answerKey,
    explanation: question.explanation,
    marks: question.marks,
    status: "approved",
  }));
}

async function main(): Promise<void> {
  let jobsAdded = 0;
  let assessmentsAdded = 0;
  let questionsAdded = 0;
  let slotsAdded = 0;

  for (const job of JOBS) {
    const [existingJob] = await db
      .select({ id: careerJobs.id })
      .from(careerJobs)
      .where(eq(careerJobs.id, job.id))
      .limit(1);
    if (!existingJob) {
      await db.insert(careerJobs).values({ ...job }).onConflictDoNothing();
      jobsAdded += 1;
    }

    const [existingAssessment] = await db
      .select()
      .from(careerAssessments)
      .where(eq(careerAssessments.jobId, job.id))
      .limit(1);

    let assessmentId = existingAssessment?.id;
    if (!existingAssessment) {
      assessmentId = `assess-${job.id.toLowerCase()}`;
      await db
        .insert(careerAssessments)
        .values({
          id: assessmentId,
          jobId: job.id,
          name: `${job.title} — Technical Set`,
          title: `${job.title} — Technical Assessment`,
          durationMinutes: 45,
          totalQuestions: 30,
          maxMarks: 100,
          passingMarks: 65,
          status: "published",
        })
        .onConflictDoNothing();
      assessmentsAdded += 1;
    } else if (existingAssessment.status !== "published") {
      await db
        .update(careerAssessments)
        .set({ status: "published", updatedAt: new Date() })
        .where(eq(careerAssessments.id, existingAssessment.id));
    }

    if (!assessmentId) continue;

    const existingQuestions = await db
      .select({ id: careerQuestions.id })
      .from(careerQuestions)
      .where(eq(careerQuestions.assessmentId, assessmentId))
      .limit(1);
    if (!existingQuestions.length) {
      const rows = questionRows(assessmentId, job.title);
      await db.insert(careerQuestions).values(rows).onConflictDoNothing();
      questionsAdded += rows.length;
    }

    const slotRows: Array<typeof careerExamSlots.$inferInsert> = [];
    for (const date of upcomingIstDates()) {
      for (const [suffix, hr] of [
        ["am", "10:00"],
        ["pm", "14:00"],
      ] as const) {
        const startAt = new Date(`${date}T${hr}:00+05:30`);
        const endAt = new Date(startAt.getTime() + 45 * 60_000);
        slotRows.push({
          id: `slot-${assessmentId}-${date.replaceAll("-", "")}-${suffix}`,
          assessmentId,
          startAt,
          endAt,
          capacity: 30,
          bookedCount: 0,
          status: "open",
        });
      }
    }
    if (slotRows.length) {
      const inserted = await db
        .insert(careerExamSlots)
        .values(slotRows)
        .onConflictDoNothing()
        .returning({ id: careerExamSlots.id });
      slotsAdded += inserted.length;
    }
  }

  console.log("Career catalog seed complete");
  console.log({
    jobsAdded,
    assessmentsAdded,
    questionsAdded,
    slotsAdded,
    jobsTotal: JOBS.length,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
