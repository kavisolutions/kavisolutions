import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash, randomInt } from "node:crypto";
import { eq } from "drizzle-orm";

import { AuthService } from "@/auth/auth.service";
import type { SessionUser } from "@/auth/auth.types";
import { sendCareerOtpEmail, mailerConfigured } from "@/_shared/mailer";
import { env } from "@/config/env";
import { DATABASE } from "@/db/drizzle/drizzle.module";
import type { Database } from "@/db/drizzle/drizzle.client";
import {
  careerCandidateProfiles,
  careerOtpCodes,
  type CareerCandidateProfileRow,
  type CareerOtpPurpose,
} from "@/db/drizzle/schema";
import { sanitizeText } from "@/_shared/text";
import { uuid } from "@/_shared/team-helpers";
import { effectiveRole } from "@/modules/career/career.constants";
import type {
  ForgotPasswordDto,
  RegisterCandidateDto,
  ResendOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from "@/modules/career/dto/career.dto";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export type CandidateProfileDto = {
  id: string;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  dateOfBirth: string;
  gender: string;
  qualification: string;
  college: string;
  university: string;
  passingYear: string;
  score: string;
  skills: string[];
  experience: string;
  candidateType: string;
  currentCompany: string;
  designation: string;
  resumeName: string;
  resumeUrl: string;
  resumeText: string;
  linkedinUrl: string;
  githubUrl: string;
  certifications: string;
  keyProjects: string;
  profileComplete: boolean;
};

export function toCandidateProfile(row: CareerCandidateProfileRow): CandidateProfileDto {
  return {
    id: row.id,
    userId: row.userId,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    location: row.location,
    dateOfBirth: row.dateOfBirth,
    gender: row.gender,
    qualification: row.qualification,
    college: row.college,
    university: row.university,
    passingYear: row.passingYear,
    score: row.score,
    skills: row.skills,
    experience: row.experience,
    candidateType: row.candidateType,
    currentCompany: row.currentCompany,
    designation: row.designation,
    resumeName: row.resumeName,
    resumeUrl: row.resumeUrl,
    resumeText: row.resumeText,
    linkedinUrl: row.linkedinUrl,
    githubUrl: row.githubUrl,
    certifications: row.certifications,
    keyProjects: row.keyProjects,
    profileComplete: row.profileComplete,
  };
}

const hashOtp = (code: string): string => createHash("sha256").update(code).digest("hex");

@Injectable()
export class CareerAuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly authService: AuthService,
  ) {}

  private async issueOtp(email: string, phone: string, purpose: CareerOtpPurpose): Promise<string> {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const normalizedEmail = email.trim().toLowerCase();
    await this.db.insert(careerOtpCodes).values({
      id: uuid(),
      email: normalizedEmail,
      phone: sanitizeText(phone, 24),
      purpose,
      codeHash: hashOtp(code),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });
    if (mailerConfigured()) {
      try {
        await sendCareerOtpEmail(normalizedEmail, code, purpose);
      } catch {
        // Registration/recovery still succeeds when mail delivery fails; the
        // local devCode is only exposed outside production.
      }
    }
    return code;
  }

  private devCode(code: string): { devCode?: string } {
    return env.NODE_ENV === "production" ? {} : { devCode: code };
  }

  async register(dto: RegisterCandidateDto) {
    const email = dto.email.trim().toLowerCase();
    const name = sanitizeText(dto.name, 120);
    const phone = sanitizeText(dto.phone, 24);
    const password = dto.password;

    const context = await this.authService.instance.$context;
    const existing = await context.internalAdapter.findUserByEmail(email);
    if (existing) {
      throw new ConflictException("An account with this email already exists");
    }

    let created: { id: string };
    try {
      created = await context.internalAdapter.createUser(
        { email, name, emailVerified: false, role: "candidate" },
        { method: "admin" },
      );
      const hashed = await context.password.hash(password);
      await context.internalAdapter.linkAccount({
        providerId: "credential",
        accountId: created.id,
        userId: created.id,
        password: hashed,
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "23505"
      ) {
        throw new ConflictException("An account with this email already exists");
      }
      throw error;
    }

    await this.db
      .insert(careerCandidateProfiles)
      .values({
        id: uuid(),
        userId: created.id,
        fullName: name,
        email,
        phone,
      })
      .onConflictDoUpdate({
        target: careerCandidateProfiles.email,
        set: { userId: created.id, fullName: name, phone, updatedAt: new Date() },
      });

    const code = await this.issueOtp(email, phone, "registration");
    return {
      ok: true,
      email,
      phone,
      requiresVerification: true,
      ...this.devCode(code),
    };
  }

  async resendOtp(dto: ResendOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const context = await this.authService.instance.$context;
    const existing = await context.internalAdapter.findUserByEmail(email);
    if (!existing) throw new NotFoundException("Account not found");

    const profile = await this.profileByEmail(email);
    const code = await this.issueOtp(email, profile?.phone ?? "", "registration");
    return { ok: true, ...this.devCode(code) };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const purpose = dto.purpose ?? "registration";
    const rows = await this.db
      .select()
      .from(careerOtpCodes)
      .where(eq(careerOtpCodes.email, email));
    const candidates = rows
      .filter((row) => row.purpose === purpose && !row.usedAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const latest = candidates[0];
    if (!latest) throw new BadRequestException("No active verification code. Request a new one.");
    if (latest.expiresAt.getTime() < Date.now()) throw new BadRequestException("Verification code expired");
    if (latest.attempts >= MAX_OTP_ATTEMPTS) throw new BadRequestException("Too many attempts. Request a new code.");

    if (latest.codeHash !== hashOtp(dto.code.trim())) {
      await this.db
        .update(careerOtpCodes)
        .set({ attempts: latest.attempts + 1 })
        .where(eq(careerOtpCodes.id, latest.id));
      throw new BadRequestException("Invalid verification code");
    }

    await this.db
      .update(careerOtpCodes)
      .set({ usedAt: new Date() })
      .where(eq(careerOtpCodes.id, latest.id));

    if (purpose === "registration") {
      const context = await this.authService.instance.$context;
      const existing = await context.internalAdapter.findUserByEmail(email);
      if (existing) {
        await context.internalAdapter.updateUser(existing.user.id, { emailVerified: true });
      }
    }

    return { ok: true, verified: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const context = await this.authService.instance.$context;
    const existing = await context.internalAdapter.findUserByEmail(email);
    if (!existing) throw new NotFoundException("No account found for that email");

    const code = await this.issueOtp(email, "", "reset_password");
    return { ok: true, email, ...this.devCode(code) };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    await this.verifyOtp({ email, code: dto.code, purpose: "reset_password" });

    const context = await this.authService.instance.$context;
    const existing = await context.internalAdapter.findUserByEmail(email);
    if (!existing) throw new NotFoundException("Account not found");

    const hashed = await context.password.hash(dto.password);
    await context.internalAdapter.updatePassword(existing.user.id, hashed);
    return { ok: true };
  }

  private async profileByEmail(email: string): Promise<CareerCandidateProfileRow | null> {
    const [row] = await this.db
      .select()
      .from(careerCandidateProfiles)
      .where(eq(careerCandidateProfiles.email, email.trim().toLowerCase()))
      .limit(1);
    return row ?? null;
  }

  async profileForUser(user: SessionUser): Promise<CareerCandidateProfileRow | null> {
    const [byUser] = await this.db
      .select()
      .from(careerCandidateProfiles)
      .where(eq(careerCandidateProfiles.userId, user.id))
      .limit(1);
    if (byUser) return byUser;
    return this.profileByEmail(user.email);
  }

  async me(user: SessionUser | null, isAdmin: boolean) {
    if (!user) {
      return { user: null, isAdmin: false, role: null, profile: null };
    }
    const profile = await this.profileForUser(user);
    return {
      user: { id: user.id, email: user.email, name: user.name ?? profile?.fullName ?? "" },
      isAdmin,
      role: effectiveRole(user, isAdmin),
      profile: profile ? toCandidateProfile(profile) : null,
    };
  }
}
