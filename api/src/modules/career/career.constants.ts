import { ForbiddenException } from "@nestjs/common";

import type { SessionUser } from "@/auth/auth.types";

export const CAREER_ROLES = ["candidate", "admin", "interviewer", "hr"] as const;
export type CareerRole = (typeof CAREER_ROLES)[number];

export const STAGE_LABELS: Record<string, string> = {
  applied: "Applied",
  under_review: "Under Review",
  assessment_ready: "Assessment Ready",
  test_scheduled: "Test Scheduled",
  assessment_in_progress: "Assessment In Progress",
  test_completed: "Test Completed",
  shortlisted: "Shortlisted",
  technical_interview: "Technical Interview",
  tech_round_2: "Tech Round 2",
  tech_cleared: "Tech Cleared",
  hr_pending: "HR Pending",
  hr_cleared: "HR Cleared",
  offer_ready: "Offer Ready",
  offer_issued: "Offer Issued",
  offer_accepted: "Offer Accepted",
  offer_rejected: "Offer Declined",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export const stageLabel = (stage: string): string => STAGE_LABELS[stage] ?? stage;

export function assertCareerRole(
  user: SessionUser | null,
  isAdmin: boolean,
  allowed: CareerRole[],
): void {
  if (!user) throw new ForbiddenException("Sign in required");
  if (isAdmin) return;
  const role = (user.role ?? "").trim().toLowerCase();
  if (allowed.includes(role as CareerRole)) return;
  /* Accounts created through Google / regular sign-up have role "user" or no
     role; effectiveRole() and the career login redirect already treat them as
     candidates. Candidate-only routes must match so a Google sign-in can open
     onboarding and save a profile. Staff roles stay excluded. */
  if (allowed.includes("candidate") && !["admin", "interviewer", "hr"].includes(role)) {
    return;
  }
  throw new ForbiddenException("You do not have access to this portal");
}

export function effectiveRole(user: SessionUser, isAdmin: boolean): CareerRole {
  if (isAdmin) return "admin";
  const role = (user.role ?? "").trim().toLowerCase();
  return (CAREER_ROLES as readonly string[]).includes(role) ? (role as CareerRole) : "candidate";
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

export function relativePosted(value: Date | string | null | undefined): string {
  if (!value) return "Recently";
  const date = typeof value === "string" ? new Date(value) : value;
  const diff = Math.max(0, Date.now() - date.getTime());
  const days = Math.floor(diff / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "Posted 1d ago";
  if (days < 7) return `Posted ${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `Posted ${weeks}w ago`;
}

export const round2 = (value: number): number => Math.round(value * 10) / 10;
