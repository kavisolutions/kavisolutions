import * as dotenv from "dotenv";

import { auth } from "@/auth/auth.config";
import { db, pool } from "@/db/drizzle/drizzle.client";
import {
  admins,
  careerApplications,
  careerAssessments,
  careerCandidateProfiles,
  careerExamAttempts,
  careerExamBookings,
  careerExamSlots,
  careerHrEvaluations,
  careerInterviews,
  careerJobs,
  careerOffers,
  careerQuestions,
  careerScorecards,
  careerOtpCodes,
} from "@/db/drizzle/schema";
import { buildCareerQuestionSet } from "@/modules/career/career-question-bank";

dotenv.config();

const PASSWORD = process.env.CAREER_SEED_PASSWORD ?? "KaviCareer@2026";

async function ensureUser(email: string, name: string, role: string): Promise<string> {
  const context = await auth.$context;
  const normalized = email.trim().toLowerCase();
  const existing = await context.internalAdapter.findUserByEmail(normalized);
  if (existing) {
    await context.internalAdapter.updateUser(existing.user.id, { role, name, emailVerified: true });
    const hashed = await context.password.hash(PASSWORD);
    await context.internalAdapter.updatePassword(existing.user.id, hashed);
    return existing.user.id;
  }
  const created = await context.internalAdapter.createUser(
    { email: normalized, name, emailVerified: true, role },
    { method: "admin" },
  );
  const hashed = await context.password.hash(PASSWORD);
  await context.internalAdapter.linkAccount({
    providerId: "credential",
    accountId: created.id,
    userId: created.id,
    password: hashed,
  });
  return created.id;
}

function questionRows(assessmentId: string, jobTitle: string, pendingIndexes: number[] = []) {
  const bank = buildCareerQuestionSet(jobTitle);
  return bank.map((question, index) => ({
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
    status: pendingIndexes.includes(index) ? "pending_review" : "approved",
  }));
}

const at = (iso: string) => new Date(iso);
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

async function main(): Promise<void> {
  await db.delete(careerOffers);
  await db.delete(careerHrEvaluations);
  await db.delete(careerScorecards);
  await db.delete(careerInterviews);
  await db.delete(careerExamAttempts);
  await db.delete(careerExamBookings);
  await db.delete(careerExamSlots);
  await db.delete(careerQuestions);
  await db.delete(careerAssessments);
  await db.delete(careerApplications);
  await db.delete(careerCandidateProfiles);
  await db.delete(careerJobs);
  await db.delete(careerOtpCodes);

  const rahulId = await ensureUser("rahul.sharma@bengaluru.dev", "Rahul Sharma", "candidate");
  const adminId = await ensureUser("ananya.deshmukh@kavisolutions.in", "Ananya Deshmukh", "admin");
  const interviewerId = await ensureUser(
    "vikramaditya.rao@kavisolutions.in",
    "Vikramaditya Rao",
    "interviewer",
  );
  const hrId = await ensureUser("niharika.verma@kavisolutions.in", "Niharika Verma", "hr");
  void adminId;
  void interviewerId;
  void hrId;

  await db.insert(admins).values([{ email: "ananya.deshmukh@kavisolutions.in" }]).onConflictDoNothing();

  await db.insert(careerJobs).values([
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
      id: "JOB-2026-419",
      slug: "senior-product-designer-design-systems",
      title: "Senior Product Designer (Design Systems)",
      category: "UI/UX Design",
      company: "Sahyadri Digital",
      location: "Gurugram (Remote)",
      experience: "3–5 yrs",
      salary: "₹18.0 LPA – ₹25.0 LPA",
      employmentType: "Full-time",
      workMode: "Remote",
      summary: "Own a multi-product enterprise design system used by global teams.",
      description: "Draft requisition pending assessment mapping.",
      status: "draft",
      postedAt: daysAgo(4),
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
      description: "Own threat modelling, IAM architecture, policy-as-code, and incident readiness across multi-cloud estates.",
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
  ]);

  await db.insert(careerCandidateProfiles).values({
    id: "profile-rahul",
    userId: rahulId,
    fullName: "Rahul Sharma",
    email: "rahul.sharma@bengaluru.dev",
    phone: "+91 98450 12410",
    location: "Bengaluru, Karnataka",
    dateOfBirth: "1999-08-14",
    gender: "Male",
    qualification: "B.Tech / B.E. — Computer Science",
    college: "National Institute of Technology Karnataka, Surathkal",
    university: "NITK Surathkal",
    passingYear: "2022",
    score: "8.94 CGPA",
    skills: ["Python", "Go", "TypeScript", "SQL", "PyTorch", "RAG / LLMs", "Kubernetes"],
    experience: "3 yrs 8 mos",
    candidateType: "Experienced",
    currentCompany: "FinEdge Technologies",
    designation: "Senior Backend Engineer",
    resumeName: "Rahul_Sharma_AI_Architect_2026.pdf",
    linkedinUrl: "linkedin.com/in/rahul-sharma-ai",
    githubUrl: "github.com/rahul-sharma-dev",
    certifications: "AWS Certified Solutions Architect – Professional (2025), CKA – Certified Kubernetes Administrator (2024)",
    keyProjects:
      "Retrieval-augmented support assistant serving 40k queries/day; multi-region Go event ingestion pipeline.",
    profileComplete: true,
  });

  await db.insert(careerAssessments).values([
    {
      id: "assess-ml-arch",
      jobId: "JOB-2026-401",
      name: "ML-Arch Set A",
      title: "AI/ML Solutions Architect — Technical Assessment",
      durationMinutes: 45,
      totalQuestions: 30,
      maxMarks: 100,
      passingMarks: 65,
      status: "published",
    },
    {
      id: "assess-go-systems",
      jobId: "JOB-2026-408",
      name: "Go-Systems v3",
      title: "Senior Backend Engineer (Go) — Technical Assessment",
      durationMinutes: 45,
      totalQuestions: 30,
      maxMarks: 100,
      passingMarks: 65,
      status: "published",
    },
    {
      id: "assess-cloud-sec",
      jobId: "JOB-2026-412",
      name: "Cloud-Sec Set B",
      title: "Cloud Security Lead — Technical Assessment",
      durationMinutes: 45,
      totalQuestions: 30,
      maxMarks: 100,
      passingMarks: 65,
      status: "draft",
    },
  ]);

  const mlQuestions = questionRows("assess-ml-arch", "AI/ML Solutions Architect");
  const goQuestions = questionRows("assess-go-systems", "Senior Backend Engineer (Go)");
  const cloudQuestions = questionRows("assess-cloud-sec", "Cloud Security Lead", [28, 29]);
  await db.insert(careerQuestions).values([...mlQuestions, ...goQuestions, ...cloudQuestions]);

  const slotValues = [
    ["slot-2026-12-16-am", "2026-12-16T10:00:00+05:30", "2026-12-16T10:45:00+05:30", 30, 12],
    ["slot-2026-12-17-pm", "2026-12-17T14:00:00+05:30", "2026-12-17T14:45:00+05:30", 30, 18],
    ["slot-2026-12-18-am", "2026-12-18T10:00:00+05:30", "2026-12-18T10:45:00+05:30", 30, 16],
    ["slot-2026-12-18-pm", "2026-12-18T14:00:00+05:30", "2026-12-18T14:45:00+05:30", 30, 24],
    ["slot-2026-12-18-eve", "2026-12-18T17:30:00+05:30", "2026-12-18T18:15:00+05:30", 30, 8],
    ["slot-2026-12-19-am", "2026-12-19T10:00:00+05:30", "2026-12-19T10:45:00+05:30", 30, 19],
    ["slot-2026-12-21-am", "2026-12-21T10:00:00+05:30", "2026-12-21T10:45:00+05:30", 30, 14],
    ["slot-2026-12-22-pm", "2026-12-22T14:00:00+05:30", "2026-12-22T14:45:00+05:30", 30, 10],
    ["slot-2026-12-23-am", "2026-12-23T10:00:00+05:30", "2026-12-23T10:45:00+05:30", 30, 20],
    ["slot-2026-12-24-pm", "2026-12-24T14:00:00+05:30", "2026-12-24T14:45:00+05:30", 30, 22],
    ["slot-2026-12-26-am", "2026-12-26T10:00:00+05:30", "2026-12-26T10:45:00+05:30", 30, 25],
    ["slot-2026-12-27-pm", "2026-12-27T14:00:00+05:30", "2026-12-27T14:45:00+05:30", 30, 26],
  ].map(([id, startAt, endAt, capacity, bookedCount]) => ({
    id: id as string,
    assessmentId: "assess-ml-arch",
    startAt: at(startAt as string),
    endAt: at(endAt as string),
    capacity: capacity as number,
    bookedCount: bookedCount as number,
    status: "open",
  }));
  await db.insert(careerExamSlots).values(slotValues);

  await db.insert(careerApplications).values([
    {
      id: "APP-2026-8492",
      userId: rahulId,
      jobId: "JOB-2026-401",
      candidateName: "Rahul Sharma",
      candidateEmail: "rahul.sharma@bengaluru.dev",
      candidatePhone: "+91 98450 12410",
      location: "Bengaluru",
      experience: "3 yrs 8 mos",
      skills: ["Python", "Go", "PyTorch", "RAG / LLMs", "Kubernetes"],
      message: "Excited to build production RAG platforms.",
      aiMatch: 94,
      stage: "assessment_ready",
      currentStage: "Slot Booking",
      status: "Assessment Ready",
      assessmentStatus: "Assessment Ready",
      createdAt: daysAgo(3),
    },
    {
      id: "APP-2026-8410",
      userId: rahulId,
      jobId: "JOB-2026-408",
      candidateName: "Rahul Sharma",
      candidateEmail: "rahul.sharma@bengaluru.dev",
      candidatePhone: "+91 98450 12410",
      location: "Hyderabad",
      experience: "3 yrs 8 mos",
      skills: ["Go", "Distributed Systems", "Redis"],
      message: "Interested in reliable payment systems.",
      aiMatch: 92,
      stage: "technical_interview",
      currentStage: "Technical Round 1",
      status: "Technical Interview",
      assessmentStatus: "Passed (86%)",
      createdAt: daysAgo(9),
    },
    {
      id: "APP-2026-8105",
      userId: rahulId,
      jobId: "JOB-2026-405",
      candidateName: "Rahul Sharma",
      candidateEmail: "rahul.sharma@bengaluru.dev",
      candidatePhone: "+91 98450 12410",
      location: "Bengaluru",
      experience: "3 yrs 8 mos",
      skills: ["Kubernetes", "Cloud", "Go"],
      message: "Cloud platform leadership.",
      aiMatch: 95,
      stage: "offer_issued",
      currentStage: "Final Offer",
      status: "Offer Sent",
      assessmentStatus: "Passed (91%)",
      createdAt: daysAgo(21),
    },
    {
      id: "APP-2026-8514",
      jobId: "JOB-2026-408",
      candidateName: "Priya Nair",
      candidateEmail: "priya.nair@example.com",
      candidatePhone: "+91 98111 22334",
      location: "Kochi",
      experience: "6.5 yrs exp · Ex-Swiggy",
      skills: ["Go", "Distributed Systems", "Redis"],
      message: "Backend systems at scale.",
      aiMatch: 92,
      stage: "tech_round_2",
      currentStage: "Tech Round 2",
      status: "Technical Interview",
      assessmentStatus: "Passed (88%)",
      createdAt: daysAgo(7),
    },
    {
      id: "APP-2026-8522",
      jobId: "JOB-2026-401",
      candidateName: "Rohan Deshpande",
      candidateEmail: "rohan.deshpande@example.com",
      candidatePhone: "+91 98222 33445",
      location: "Pune",
      experience: "5 yrs exp · Ex-Freshworks",
      skills: ["Python", "LLM Architecture", "Vector Search"],
      message: "Applied AI architecture.",
      aiMatch: 85,
      stage: "technical_interview",
      currentStage: "Technical Round 1",
      status: "Technical Interview",
      assessmentStatus: "Passed (85%)",
      createdAt: daysAgo(6),
    },
    {
      id: "APP-2026-8504",
      jobId: "JOB-2026-401",
      candidateName: "Kavya Krishnan",
      candidateEmail: "kavya.krishnan@example.com",
      candidatePhone: "+91 98333 44556",
      location: "Bengaluru",
      experience: "4.5 yrs exp · Ex-Zoho",
      skills: ["Python", "PyTorch", "MLOps"],
      message: "Applied AI engineer.",
      aiMatch: 88,
      stage: "tech_cleared",
      currentStage: "HR Evaluation",
      status: "Offer Ready",
      assessmentStatus: "Passed (89%)",
      createdAt: daysAgo(8),
    },
    {
      id: "APP-2026-8539",
      jobId: "JOB-2026-412",
      candidateName: "Siddharth Iyer",
      candidateEmail: "siddharth.iyer@example.com",
      candidatePhone: "+91 98444 55667",
      location: "Chennai",
      experience: "8 yrs exp · Ex-Zoho",
      skills: ["Kubernetes", "IAM", "Threat Modeling"],
      message: "Cloud security leadership.",
      aiMatch: 87,
      stage: "hr_pending",
      currentStage: "HR Evaluation",
      status: "HR Round Pending",
      assessmentStatus: "Passed (84%)",
      createdAt: daysAgo(10),
    },
    {
      id: "APP-2026-8560",
      jobId: "JOB-2026-401",
      candidateName: "Meera Kulkarni",
      candidateEmail: "meera.kulkarni@example.com",
      candidatePhone: "+91 98555 66778",
      location: "Pune",
      experience: "4 yrs exp · Ex-Persistent",
      skills: ["Python", "MLOps", "Spark"],
      message: "ML platform engineering.",
      aiMatch: 85,
      stage: "assessment_in_progress",
      currentStage: "Assessment In Progress",
      status: "Assessment In Progress",
      assessmentStatus: "In Progress",
      createdAt: daysAgo(2),
    },
    {
      id: "APP-2026-8612",
      jobId: "JOB-2026-408",
      candidateName: "Arjun Malhotra",
      candidateEmail: "arjun.malhotra@example.com",
      candidatePhone: "+91 98666 77889",
      location: "Hyderabad",
      experience: "5 yrs exp",
      skills: ["Go", "Kafka", "Kubernetes"],
      message: "Backend infrastructure.",
      aiMatch: 82,
      stage: "assessment_in_progress",
      currentStage: "Assessment In Progress",
      status: "Assessment In Progress",
      assessmentStatus: "In Progress",
      createdAt: daysAgo(1),
    },
    {
      id: "APP-2026-8620",
      jobId: "JOB-2026-412",
      candidateName: "Sneha Reddy",
      candidateEmail: "sneha.reddy@example.com",
      candidatePhone: "+91 98777 88990",
      location: "Bengaluru",
      experience: "6 yrs exp",
      skills: ["Security", "IAM", "Terraform"],
      message: "Cloud compliance.",
      aiMatch: 86,
      stage: "assessment_in_progress",
      currentStage: "Assessment In Progress",
      status: "Assessment In Progress",
      assessmentStatus: "In Progress",
      createdAt: daysAgo(1),
    },
  ]);

  // re-sync the live booking row after applications exist
  await db.insert(careerExamBookings).values({
    id: "booking-meera",
    applicationId: "APP-2026-8560",
    slotId: "slot-2026-12-18-am",
    status: "booked",
  });

  const now = Date.now();
  await db.insert(careerExamAttempts).values([
    {
      id: "attempt-8410",
      applicationId: "APP-2026-8410",
      assessmentId: "assess-go-systems",
      userId: rahulId,
      status: "submitted",
      startedAt: new Date(now - 2 * 86_400_000),
      expiresAt: new Date(now - 2 * 86_400_000 + 45 * 60_000),
      submittedAt: new Date(now - 2 * 86_400_000 + 40 * 60_000),
      lastSavedAt: new Date(now - 2 * 86_400_000 + 40 * 60_000),
      answers: {},
      objectiveScore: 92,
      subjectiveScore: 85,
      score: 86,
      maxScore: 100,
      categoryBreakdown: [
        { label: "System Architecture", score: 92 },
        { label: "Distributed Systems & Caching", score: 88 },
        { label: "Algorithms & Coding (Go / Python)", score: 84 },
        { label: "SQL & Data Modeling", score: 80 },
      ],
      strengths: [
        "Strong grasp of idempotent APIs and distributed rate limiting.",
        "Clean edge-case handling in coding solutions.",
      ],
      improvements: ["Optimize composite index ordering for multi-tenant SQL queries."],
    },
    {
      id: "attempt-8514",
      applicationId: "APP-2026-8514",
      assessmentId: "assess-go-systems",
      status: "submitted",
      startedAt: new Date(now - 4 * 86_400_000),
      expiresAt: new Date(now - 4 * 86_400_000 + 45 * 60_000),
      submittedAt: new Date(now - 4 * 86_400_000 + 38 * 60_000),
      answers: {},
      objectiveScore: 89,
      subjectiveScore: 86,
      score: 88,
      maxScore: 100,
      categoryBreakdown: [
        { label: "System Architecture", score: 90 },
        { label: "Distributed Systems & Caching", score: 88 },
        { label: "Algorithms & Coding (Go / Python)", score: 87 },
        { label: "SQL & Data Modeling", score: 84 },
      ],
      strengths: ["Excellent concurrency design and backpressure handling."],
      improvements: ["Add more detail on cache invalidation edge cases."],
    },
    {
      id: "attempt-8522",
      applicationId: "APP-2026-8522",
      assessmentId: "assess-ml-arch",
      status: "submitted",
      startedAt: new Date(now - 3 * 86_400_000),
      expiresAt: new Date(now - 3 * 86_400_000 + 45 * 60_000),
      submittedAt: new Date(now - 3 * 86_400_000 + 42 * 60_000),
      answers: {},
      objectiveScore: 84,
      subjectiveScore: 86,
      score: 85,
      maxScore: 100,
      categoryBreakdown: [
        { label: "System Architecture", score: 86 },
        { label: "Distributed Systems & Caching", score: 84 },
        { label: "Algorithms & Coding (Go / Python)", score: 85 },
        { label: "SQL & Data Modeling", score: 82 },
      ],
      strengths: ["Good understanding of LLM evaluation pipelines."],
      improvements: ["Strengthen vector index tuning trade-offs."],
    },
    {
      id: "attempt-8504",
      applicationId: "APP-2026-8504",
      assessmentId: "assess-ml-arch",
      status: "submitted",
      startedAt: new Date(now - 5 * 86_400_000),
      expiresAt: new Date(now - 5 * 86_400_000 + 45 * 60_000),
      submittedAt: new Date(now - 5 * 86_400_000 + 41 * 60_000),
      answers: {},
      objectiveScore: 90,
      subjectiveScore: 88,
      score: 89,
      maxScore: 100,
      categoryBreakdown: [
        { label: "System Architecture", score: 91 },
        { label: "Distributed Systems & Caching", score: 89 },
        { label: "Algorithms & Coding (Go / Python)", score: 88 },
        { label: "SQL & Data Modeling", score: 86 },
      ],
      strengths: ["Strong production ML systems judgement."],
      improvements: ["Improve cost analysis for vector storage."],
    },
    {
      id: "attempt-8539",
      applicationId: "APP-2026-8539",
      assessmentId: "assess-cloud-sec",
      status: "submitted",
      startedAt: new Date(now - 6 * 86_400_000),
      expiresAt: new Date(now - 6 * 86_400_000 + 45 * 60_000),
      submittedAt: new Date(now - 6 * 86_400_000 + 39 * 60_000),
      answers: {},
      objectiveScore: 87,
      subjectiveScore: 81,
      score: 84,
      maxScore: 100,
      categoryBreakdown: [
        { label: "Security & Compliance", score: 90 },
        { label: "Cloud & DevOps", score: 86 },
        { label: "System Architecture", score: 82 },
      ],
      strengths: ["Deep Kubernetes policy and IAM knowledge."],
      improvements: ["Expand on incident-response tabletop exercises."],
    },
    {
      id: "attempt-meera",
      applicationId: "APP-2026-8560",
      assessmentId: "assess-ml-arch",
      slotId: "slot-2026-12-18-am",
      status: "in_progress",
      startedAt: new Date(now - 10 * 60_000),
      expiresAt: new Date(now + 35 * 60_000),
      answers: Object.fromEntries(mlQuestions.slice(0, 22).map((q) => [q.id, "1"])),
      currentQuestion: 22,
    },
    {
      id: "attempt-arjun",
      applicationId: "APP-2026-8612",
      assessmentId: "assess-go-systems",
      status: "in_progress",
      startedAt: new Date(now - 5 * 60_000),
      expiresAt: new Date(now + 40 * 60_000),
      answers: Object.fromEntries(goQuestions.slice(0, 17).map((q) => [q.id, "1"])),
      currentQuestion: 17,
      tabSwitches: 2,
      integrityFlags: 1,
    },
    {
      id: "attempt-sneha",
      applicationId: "APP-2026-8620",
      assessmentId: "assess-cloud-sec",
      status: "in_progress",
      startedAt: new Date(now - 8 * 60_000),
      expiresAt: new Date(now + 37 * 60_000),
      answers: Object.fromEntries(cloudQuestions.slice(0, 25).map((q) => [q.id, "1"])),
      currentQuestion: 25,
    },
  ]);

  await db.insert(careerInterviews).values([
    {
      id: "int-8410-tech1",
      applicationId: "APP-2026-8410",
      round: "Technical Round 1",
      title: "Technical Round 1 — Senior Backend Engineer",
      interviewerEmail: "vikramaditya.rao@kavisolutions.in",
      interviewerName: "Vikramaditya Rao",
      scheduledAt: at("2026-12-15T11:30:00+05:30"),
      durationMinutes: 60,
      meetingUrl: "https://meet.kavisolutions.in/career/int-8410-tech1",
      status: "scheduled",
    },
    {
      id: "int-8504-tech2",
      applicationId: "APP-2026-8504",
      round: "Technical Round 2",
      title: "Round 2: LLM Architecture & Vector Pipelines",
      interviewerEmail: "vikramaditya.rao@kavisolutions.in",
      interviewerName: "Vikramaditya Rao",
      scheduledAt: at("2026-12-17T11:00:00+05:30"),
      durationMinutes: 60,
      meetingUrl: "https://meet.kavisolutions.in/career/int-8504-tech2",
      status: "completed",
    },
    {
      id: "int-8514-tech2",
      applicationId: "APP-2026-8514",
      round: "Technical Round 2",
      title: "Round 2: Distributed Systems & Concurrency",
      interviewerEmail: "vikramaditya.rao@kavisolutions.in",
      interviewerName: "Vikramaditya Rao",
      scheduledAt: at("2026-12-18T11:00:00+05:30"),
      durationMinutes: 60,
      meetingUrl: "https://meet.kavisolutions.in/career/int-8514-tech2",
      status: "confirmed",
    },
    {
      id: "int-8522-tech1",
      applicationId: "APP-2026-8522",
      round: "Technical Round 1",
      title: "Round 1: LLM Architecture & Vector Pipelines",
      interviewerEmail: "vikramaditya.rao@kavisolutions.in",
      interviewerName: "Vikramaditya Rao",
      scheduledAt: at("2026-12-18T14:30:00+05:30"),
      durationMinutes: 60,
      meetingUrl: "https://meet.kavisolutions.in/career/int-8522-tech1",
      status: "scheduled",
    },
    {
      id: "int-8539-hr",
      applicationId: "APP-2026-8539",
      round: "HR Evaluation",
      title: "HR Evaluation — Cloud Security Lead",
      interviewerEmail: "niharika.verma@kavisolutions.in",
      interviewerName: "Niharika Verma",
      scheduledAt: at("2026-12-20T15:30:00+05:30"),
      durationMinutes: 45,
      meetingUrl: "https://meet.kavisolutions.in/career/int-8539-hr",
      status: "scheduled",
    },
  ]);

  await db.insert(careerScorecards).values({
    id: "scorecard-8504",
    interviewId: "int-8504-tech2",
    interviewerEmail: "vikramaditya.rao@kavisolutions.in",
    ratings: {
      system_design: "5 — Exceptional (Principal Bar)",
      go_concurrency: "4 — Strong Hire",
      database_tradeoffs: "4 — Strong Hire",
      communication: "5 — Clear & Structured",
    },
    notes:
      "Strong grasp of distributed rate limiting, consistent hashing, and clear communication under ambiguity.",
    recommendation: "Strong Hire",
    status: "submitted",
    submittedAt: new Date(now - 1 * 86_400_000),
  });

  await db.insert(careerHrEvaluations).values([
    {
      id: "hr-eval-kavya",
      applicationId: "APP-2026-8504",
      currentCtc: "₹18.0 LPA (Fixed)",
      expectedCtc: "₹29.5 LPA",
      noticePeriod: "30 Days (Negotiable · No Buyout Needed)",
      cultureAlignment: "5 — High Ownership & Mentoring Fit",
      notes: "HR cleared; pending offer generation.",
      status: "approved",
    },
    {
      id: "hr-eval-siddharth",
      applicationId: "APP-2026-8539",
      currentCtc: "₹21.0 LPA (Fixed)",
      expectedCtc: "₹26.5 LPA",
      noticePeriod: "30 Days (Negotiable · No Buyout Needed)",
      cultureAlignment: "5 — High Ownership & Mentoring Fit",
      notes:
        "Confirmed willingness to relocate from Chennai to Pune hybrid office by 15 Jan 2027. Background verification consent signed.",
      status: "pending",
    },
  ]);

  await db.insert(careerOffers).values({
    id: "offer-8105",
    applicationId: "APP-2026-8105",
    candidateName: "Rahul Sharma",
    jobTitle: "Cloud Systems Lead",
    company: "Kaveri Cloud Systems Pvt. Ltd.",
    location: "Bengaluru",
    refNumber: "KCS/HR/2026/8105",
    baseAnnual: 2_500_000,
    variableAnnual: 350_000,
    totalAnnual: 2_850_000,
    joiningDate: "2027-01-15",
    respondBy: "2026-12-22",
    status: "released",
    createdBy: "niharika.verma@kavisolutions.in",
    releasedAt: new Date(now - 2 * 86_400_000),
  });

  console.log("Career seed complete");
  console.log("Accounts (password: %s):", PASSWORD);
  console.log("  candidate: rahul.sharma@bengaluru.dev");
  console.log("  admin: ananya.deshmukh@kavisolutions.in");
  console.log("  interviewer: vikramaditya.rao@kavisolutions.in");
  console.log("  hr: niharika.verma@kavisolutions.in");
  await pool.end();
}

void main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
