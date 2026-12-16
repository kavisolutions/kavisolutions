/* End-to-end API test for the Kavi Career module.
 * Run against a local API with the career seed applied:
 *   node scripts/test-career-e2e.mjs
 */
const API = (process.env.API_URL ?? "http://127.0.0.1:2601").replace(/\/+$/, "");
let requestCounter = 0;

const assert = (condition, message) => {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
  console.log(`  ok  ${message}`);
};

class Client {
  constructor(label) {
    this.label = label;
    this.cookies = new Map();
  }

  cookieHeader() {
    return Array.from(this.cookies.entries())
      .map(([key, value]) => `${key}=${value}`)
      .join("; ");
  }

  async request(path, options = {}) {
    requestCounter += 1;
    const headers = {
      Accept: "application/json",
      Origin: "http://localhost:2608",
      "X-Real-IP": `10.99.${this.label.length}.${requestCounter % 250}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers ?? {}),
    };
    const cookie = this.cookieHeader();
    if (cookie) headers.Cookie = cookie;

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers,
      body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body,
      credentials: "include",
    });

    const setCookies = response.headers.getSetCookie?.() ?? [];
    for (const raw of setCookies) {
      const [pair] = raw.split(";");
      const index = pair.indexOf("=");
      if (index > 0) this.cookies.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
    }

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!response.ok) {
      const error = new Error(`${this.label} ${options.method ?? "GET"} ${path} -> ${response.status}: ${text.slice(0, 300)}`);
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  get(path) {
    return this.request(path);
  }

  post(path, body = {}) {
    return this.request(path, { method: "POST", body });
  }

  put(path, body = {}) {
    return this.request(path, { method: "PUT", body });
  }

  patch(path, body = {}) {
    return this.request(path, { method: "PATCH", body });
  }

  async expectStatus(path, options, expectedStatus) {
    try {
      await this.request(path, options);
      throw new Error(`Expected ${expectedStatus} but request succeeded`);
    } catch (error) {
      if (error.status !== expectedStatus) throw error;
      return true;
    }
  }
}

async function signIn(client, email, password) {
  const result = await client.post("/api/auth/sign-in/email", { email, password });
  assert(result?.user?.email === email, `${client.label} signed in as ${email}`);
  return result;
}

async function main() {
  const suffix = Date.now().toString().slice(-6);
  const email = `e2e.candidate.${suffix}@example.com`;
  const password = "KaviCareer@2026";
  const newPassword = "KaviCareer@2027";

  console.log("\n[1] Public jobs");
  const publicClient = new Client("public");
  const jobs = await publicClient.get("/api/career/jobs");
  assert(jobs.jobs.length >= 5, "public jobs list returns open roles");
  const job401 = jobs.jobs.find((job) => job.id === "JOB-2026-401");
  assert(Boolean(job401), "AI/ML Solutions Architect job is public");
  const jobDetail = await publicClient.get(`/api/career/jobs/${job401.slug}`);
  assert(jobDetail.job.id === job401.id, "job detail lookup works");

  console.log("\n[2] Candidate registration + OTP + auth");
  const candidate = new Client("candidate");
  const registration = await candidate.post("/api/career/auth/register", {
    name: "E2E Candidate",
    email,
    phone: "+919845012410",
    password,
  });
  assert(registration.ok && registration.devCode, "registration returns local dev OTP");
  await candidate.expectStatus("/api/career/candidate/dashboard", {}, 401);
  await signIn(candidate, email, password);
  const me = await candidate.get("/api/career/auth/me");
  assert(me.role === "candidate" && me.user.email === email, "me reports candidate session");
  const verified = await candidate.post("/api/career/auth/verify-otp", {
    email,
    code: registration.devCode,
    purpose: "registration",
  });
  assert(verified.verified, "OTP verification succeeds");

  const profileUpdate = await candidate.put("/api/career/candidate/profile", {
    fullName: "E2E Candidate",
    phone: "+91 98450 12410",
    location: "Bengaluru, Karnataka",
    dateOfBirth: "1998-02-10",
    gender: "Prefer not to say",
    qualification: "B.Tech / B.E. — Computer Science",
    college: "IIT Hyderabad",
    university: "IIT Hyderabad",
    passingYear: "2021",
    score: "8.8 CGPA",
    skills: ["Python", "Go", "Kubernetes"],
    experience: "4 yrs",
    candidateType: "Experienced",
    currentCompany: "E2E Labs",
    designation: "Platform Engineer",
    resumeName: "E2E_Candidate_Resume.pdf",
    linkedinUrl: "linkedin.com/in/e2e-candidate",
    githubUrl: "github.com/e2e-candidate",
    certifications: "CKA",
    keyProjects: "E2E distributed test harness",
    profileComplete: true,
  });
  assert(profileUpdate.profile.profileComplete === true, "candidate profile update persists");
  const fetchedProfile = await candidate.get("/api/career/candidate/profile");
  assert(fetchedProfile.profile.skills.includes("Python"), "candidate profile reloads saved skills");

  console.log("\n[3] Forgot/reset password");
  const forgot = await candidate.post("/api/career/auth/forgot-password", { email });
  assert(Boolean(forgot.devCode), "forgot password returns local reset code");
  const reset = await candidate.post("/api/career/auth/reset-password", {
    email,
    code: forgot.devCode,
    password: newPassword,
  });
  assert(reset.ok, "password reset succeeds");
  const relogin = new Client("candidate-relogin");
  await signIn(relogin, email, newPassword);
  const candidateSession = relogin;

  console.log("\n[4] Apply, admin invite, slot booking, exam, results");
  const application = await candidateSession.post("/api/career/applications", {
    jobId: "JOB-2026-401",
    jobSlug: job401.slug,
    name: "E2E Candidate",
    email,
    phone: "+91 98450 12410",
    location: "Bengaluru",
    experience: "4 yrs",
    message: "I am excited to apply for the AI/ML Solutions Architect role with my platform experience.",
  });
  assert(application.id.startsWith("APP-"), "public application creates an application ID");
  await candidateSession.expectStatus("/api/career/applications", {
    method: "POST",
    body: {
      jobId: "JOB-2026-401",
      name: "E2E Candidate",
      email,
      message: "Duplicate application should be rejected by the API.",
    },
  }, 409);

  const admin = new Client("admin");
  await signIn(admin, "ananya.deshmukh@kavisolutions.in", password);
  const adminMe = await admin.get("/api/career/auth/me");
  assert(adminMe.role === "admin" && adminMe.isAdmin, "admin account has admin role");
  await candidateSession.expectStatus("/api/career/admin/dashboard", {}, 403);
  await candidateSession.expectStatus("/api/auth/sign-in/email", { method: "POST", body: { email, password: "wrong" } }, 401);

  const candidates = await admin.get(`/api/career/admin/candidates?search=${encodeURIComponent(email)}`);
  assert(candidates.candidates.length === 1 && candidates.candidates[0].id === application.id, "admin candidate search finds new applicant");
  const invited = await admin.post("/api/career/admin/candidates/invite-exam", { applicationIds: [application.id] });
  assert(invited.updated === 1, "admin invites candidate to exam");

  const slots = await candidateSession.get(`/api/career/candidate/slots?applicationId=${application.id}`);
  assert(slots.slots.length > 0, "slots are listed for application assessment");
  const slot = slots.slots.find((item) => item.remaining > 0);
  assert(Boolean(slot), "available slot found");
  const booking = await candidateSession.post("/api/career/candidate/slots/book", {
    applicationId: application.id,
    slotId: slot.id,
  });
  assert(booking.booking.status === "booked", "candidate books exam slot");

  const started = await candidateSession.post("/api/career/candidate/exams/start", {
    applicationId: application.id,
  });
  assert(started.attempt.status === "in_progress" && started.questions.length === 30, "exam starts with 30 locked questions");
  assert(started.remainingSeconds > 0, "server timer is running");
  await candidateSession.patch(`/api/career/candidate/exams/${started.attempt.id}/save`, {
    answers: { [started.questions[0].id]: "1" },
    markedForReview: [3],
    currentQuestion: 2,
    tabSwitches: 1,
  });
  const answers = {};
  for (const question of started.questions) {
    if (question.type === "mcq") answers[question.id] = "1";
    else if (question.type === "multi") answers[question.id] = [0, 1];
    else answers[question.id] = "A detailed architecture answer covering failure modes, retries, state recovery, and observability.";
  }
  const submitted = await candidateSession.post(`/api/career/candidate/exams/${started.attempt.id}/submit`, {
    answers,
    tabSwitches: 1,
  });
  assert(submitted.attempt.status === "submitted" && submitted.result.passed, "exam submission is graded and passed");
  assert(submitted.result.percentage >= 90, "correct answers produce a high score");
  await candidateSession.expectStatus(`/api/career/candidate/exams/${started.attempt.id}/submit`, {
    method: "POST",
    body: { answers },
  }, 409);
  const results = await candidateSession.get(`/api/career/candidate/assessments/results?applicationId=${application.id}`);
  assert(results.applicationId === application.id && results.passed, "candidate results endpoint returns graded result");
  const notifications = await candidateSession.get("/api/career/candidate/notifications");
  assert(Array.isArray(notifications.notifications) && notifications.notifications.length > 0, "candidate notifications derive from lifecycle");

  console.log("\n[5] Admin jobs, assessment studio, ranking, live monitoring, reports");
  const createdJob = await admin.post("/api/career/admin/jobs", {
    title: `E2E Platform Engineer ${suffix}`,
    category: "Cloud & DevOps",
    location: "Bengaluru (Hybrid)",
    salary: "₹20.0 – ₹28.0 LPA",
    status: "active",
  });
  assert(createdJob.job.id.startsWith("JOB-"), "admin creates job requisition");
  const generated = await admin.post("/api/career/admin/assessments/generate", {
    jobId: createdJob.job.id,
    name: `E2E Set ${suffix}`,
  });
  assert(generated.generated === 30 && generated.questions.length === 30, "assessment studio generates 30 questions");
  const pendingQuestions = generated.questions.filter((q) => q.status === "pending_review");
  assert(pendingQuestions.length > 0, "generated set contains questions awaiting review");
  for (const question of pendingQuestions) {
    await admin.patch(`/api/career/admin/questions/${question.id}`, { status: "approved" });
  }
  const published = await admin.post(`/api/career/admin/assessments/${generated.assessment.id}/publish`, {});
  assert(published.assessment.status === "published", "reviewed assessment publishes successfully");
  const generatedForRegen = await admin.post(`/api/career/admin/assessments/generate`, {
    jobId: createdJob.job.id,
    assessmentId: generated.assessment.id,
    name: `E2E Set ${suffix}`,
  });
  const pendingAfterRegen = generatedForRegen.questions.filter((q) => q.status === "pending_review");
  const regen = await admin.post(`/api/career/admin/questions/${pendingAfterRegen[0].id}/regenerate`, {});
  assert(regen.question.status === "pending_review", "question regenerate queues review");
  await admin.patch(`/api/career/admin/questions/${pendingAfterRegen[0].id}`, { status: "approved" });
  for (const question of pendingAfterRegen.slice(1)) {
    await admin.patch(`/api/career/admin/questions/${question.id}`, { status: "approved" });
  }
  await admin.post(`/api/career/admin/assessments/${generated.assessment.id}/publish`, {});

  const ranking = await admin.get("/api/career/admin/ranking?jobId=JOB-2026-401");
  assert(ranking.rows.some((row) => row.applicationId === application.id), "new candidate appears in ranking");
  const shortlist = await admin.post("/api/career/admin/ranking/shortlist", { jobId: "JOB-2026-401", count: 12 });
  assert(shortlist.shortlisted >= 1, "admin shortlists candidates");
  const dashboard = await admin.get("/api/career/admin/dashboard");
  assert(typeof dashboard.metrics.totalCandidates === "number" && dashboard.funnel.length === 5, "admin dashboard aggregates metrics and funnel");
  const candidatesAfterShortlist = await admin.get(`/api/career/admin/candidates?search=${encodeURIComponent(email)}`);
  assert(candidatesAfterShortlist.candidates[0].stageCode === "shortlisted", "candidate stage transitions after shortlist");
  const live = await admin.get("/api/career/admin/exams/live");
  assert(Array.isArray(live.rows) && live.summary.active >= 1, "live exam monitoring lists active attempts");
  const flagged = live.rows.find((row) => row.flagged);
  assert(Boolean(flagged), "seeded flagged attempt appears in live monitoring");
  await admin.post(`/api/career/admin/exams/${flagged.id}/warn`, {});
  const liveAfterWarn = await admin.get("/api/career/admin/exams/live");
  assert(liveAfterWarn.rows.find((row) => row.id === flagged.id).warned === true, "admin warning is recorded on attempt");
  const reports = await admin.get("/api/career/admin/reports");
  assert(typeof reports.metrics.offerAcceptanceRate === "number", "admin reports return analytics");
  const savedSettings = await admin.put("/api/career/admin/settings", { strictTabLock: true, autoCalibration: false });
  assert(savedSettings.governance.autoCalibration === false, "admin governance settings persist");
  await admin.put("/api/career/admin/settings", { strictTabLock: true, autoCalibration: true });

  console.log("\n[6] Interviewer panel + scorecard");
  const interview = await admin.post("/api/career/admin/interviews", {
    applicationId: application.id,
    round: "Technical Round 1",
    title: "E2E Technical Round 1",
    interviewerEmail: "vikramaditya.rao@kavisolutions.in",
    interviewerName: "Vikramaditya Rao",
    scheduledAt: "2026-12-19T11:00:00+05:30",
    durationMinutes: 60,
  });
  assert(interview.interview.status === "scheduled", "admin assigns interview panel");

  const interviewer = new Client("interviewer");
  await signIn(interviewer, "vikramaditya.rao@kavisolutions.in", password);
  const interviewerMe = await interviewer.get("/api/career/auth/me");
  assert(interviewerMe.role === "interviewer", "interviewer role login works");
  await interviewer.expectStatus("/api/career/hr/overview", {}, 403);
  const interviewerInterviews = await interviewer.get("/api/career/interviewer/interviews");
  assert(interviewerInterviews.interviews.some((item) => item.id === interview.interview.id), "interviewer sees assigned interview");
  const dossier = await interviewer.get("/api/career/interviewer/candidates");
  assert(dossier.candidates.some((item) => item.applicationId === application.id), "interviewer dossier includes assigned candidate");
  const evaluation = await interviewer.get(`/api/career/interviewer/evaluations/${interview.interview.id}`);
  assert(evaluation.candidate.applicationId === application.id, "evaluation form loads candidate context");
  const scorecard = await interviewer.put(`/api/career/interviewer/evaluations/${interview.interview.id}`, {
    ratings: { system_design: "5 — Exceptional (Principal Bar)", communication: "5 — Clear & Structured" },
    notes: "Excellent distributed systems judgement and clear communication.",
    recommendation: "Strong Hire",
    status: "submitted",
  });
  assert(scorecard.scorecard.status === "submitted", "interviewer submits scorecard");

  console.log("\n[7] HR evaluation, offer generation, candidate response");
  const hr = new Client("hr");
  await signIn(hr, "niharika.verma@kavisolutions.in", password);
  const hrMe = await hr.get("/api/career/auth/me");
  assert(hrMe.role === "hr", "HR role login works");
  await hr.expectStatus("/api/career/admin/dashboard", {}, 403);
  const hrOverviewBefore = await hr.get("/api/career/hr/overview");
  assert(hrOverviewBefore.candidates.some((item) => item.applicationId === application.id), "HR queue receives tech-cleared candidate");
  const hrEval = await hr.get(`/api/career/hr/evaluations/${application.id}`);
  assert(hrEval.candidate.name === "E2E Candidate", "HR evaluation loads candidate context");
  const approved = await hr.put(`/api/career/hr/evaluations/${application.id}`, {
    currentCtc: "₹18.0 LPA",
    expectedCtc: "₹26.0 LPA",
    noticePeriod: "30 Days (Negotiable · No Buyout Needed)",
    cultureAlignment: "5 — High Ownership & Mentoring Fit",
    notes: "E2E HR cleared candidate.",
    approve: true,
  });
  assert(approved.evaluation.status === "approved", "HR approves candidate for final offer");
  const offer = await hr.post("/api/career/hr/offers", {
    applicationId: application.id,
    baseAnnual: 2200000,
    variableAnnual: 400000,
    joiningDate: "2027-01-15",
    respondBy: "2026-12-22",
  });
  assert(offer.offer.totalAnnual === 2600000 && offer.offer.status === "draft", "HR generates offer letter draft");
  const dispatched = await hr.post(`/api/career/hr/offers/${offer.offer.id}/dispatch`, {});
  assert(dispatched.offer.status === "released", "HR dispatches signed offer");
  const offers = await candidateSession.get("/api/career/candidate/offers");
  assert(offers.offers.some((item) => item.id === offer.offer.id && item.status === "released"), "candidate sees released offer");
  const accepted = await candidateSession.post(`/api/career/candidate/offers/${offer.offer.id}/respond`, { action: "accept" });
  assert(accepted.offer.status === "accepted", "candidate accepts offer");
  const analytics = await hr.get("/api/career/hr/analytics");
  assert(typeof analytics.metrics.offerAcceptanceRate === "number" && analytics.hubs.length >= 1, "HR analytics aggregates offers");
  const candidateAfterAccept = await candidateSession.get("/api/career/candidate/applications");
  assert(candidateAfterAccept.applications.find((item) => item.id === application.id).stageCode === "offer_accepted", "application stage updates after offer acceptance");

  console.log("\nALL CAREER E2E API CHECKS PASSED");
}

main().catch((error) => {
  console.error("\nCAREER E2E FAILED:", error.message);
  if (error.data) console.error(JSON.stringify(error.data, null, 2));
  process.exit(1);
});
