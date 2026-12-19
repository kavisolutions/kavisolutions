import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class RegisterCandidateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(20)
  phone!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class VerifyOtpDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(8)
  code!: string;

  @IsOptional()
  @IsIn(["registration", "reset_password"])
  purpose?: "registration" | "reset_password";
}

export class ResendOtpDto {
  @IsEmail()
  email!: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(8)
  code!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class UpdateCandidateProfileDto {
  @IsOptional() @IsString() @MaxLength(120) fullName?: string;
  @IsOptional() @IsString() @MaxLength(160) phone?: string;
  @IsOptional() @IsString() @MaxLength(160) location?: string;
  @IsOptional() @IsString() @MaxLength(40) dateOfBirth?: string;
  @IsOptional() @IsString() @MaxLength(40) gender?: string;
  @IsOptional() @IsString() @MaxLength(160) qualification?: string;
  @IsOptional() @IsString() @MaxLength(200) college?: string;
  @IsOptional() @IsString() @MaxLength(200) university?: string;
  @IsOptional() @IsString() @MaxLength(20) passingYear?: string;
  @IsOptional() @IsString() @MaxLength(40) score?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
  @IsOptional() @IsString() @MaxLength(80) experience?: string;
  @IsOptional() @IsString() @MaxLength(40) candidateType?: string;
  @IsOptional() @IsString() @MaxLength(160) currentCompany?: string;
  @IsOptional() @IsString() @MaxLength(120) designation?: string;
  @IsOptional() @IsString() @MaxLength(200) resumeName?: string;
  @IsOptional() @IsString() @MaxLength(1000) resumeUrl?: string;
  @IsOptional() @IsString() @MaxLength(12000) resumeText?: string;
  @IsOptional() @IsString() @MaxLength(500) linkedinUrl?: string;
  @IsOptional() @IsString() @MaxLength(500) githubUrl?: string;
  @IsOptional() @IsString() @MaxLength(2000) certifications?: string;
  @IsOptional() @IsString() @MaxLength(2000) keyProjects?: string;
  @IsOptional() @IsBoolean() profileComplete?: boolean;
}

export class CreateApplicationDto {
  @IsOptional() @IsString() @MaxLength(120) jobId?: string;
  @IsOptional() @IsString() @MaxLength(160) jobSlug?: string;
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsEmail() @MaxLength(200) email!: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(500) portfolioUrl?: string;
  @IsString() @MinLength(10) @MaxLength(4000) message!: string;
  @IsOptional() @IsString() @MaxLength(1000) resumeUrl?: string;
  @IsOptional() @IsString() @MaxLength(160) location?: string;
  @IsOptional() @IsString() @MaxLength(80) experience?: string;
}

export class CreateJobDto {
  @IsString() @MinLength(3) @MaxLength(160) title!: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string;
  @IsOptional() @IsString() @MaxLength(160) company?: string;
  @IsOptional() @IsString() @MaxLength(160) location?: string;
  @IsOptional() @IsString() @MaxLength(80) experience?: string;
  @IsOptional() @IsString() @MaxLength(120) salary?: string;
  @IsOptional() @IsString() @MaxLength(60) employmentType?: string;
  @IsOptional() @IsString() @MaxLength(60) workMode?: string;
  @IsOptional() @IsString() @MaxLength(200) team?: string;
  @IsOptional() @IsString() @MaxLength(1000) summary?: string;
  @IsOptional() @IsString() @MaxLength(6000) description?: string;
  @IsOptional() @IsIn(["draft", "active", "closed"]) status?: "draft" | "active" | "closed";
}

export class UpdateJobDto {
  @IsOptional() @IsString() @MaxLength(160) title?: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string;
  @IsOptional() @IsString() @MaxLength(160) company?: string;
  @IsOptional() @IsString() @MaxLength(160) location?: string;
  @IsOptional() @IsString() @MaxLength(80) experience?: string;
  @IsOptional() @IsString() @MaxLength(120) salary?: string;
  @IsOptional() @IsString() @MaxLength(60) employmentType?: string;
  @IsOptional() @IsString() @MaxLength(60) workMode?: string;
  @IsOptional() @IsString() @MaxLength(1000) summary?: string;
  @IsOptional() @IsString() @MaxLength(6000) description?: string;
  @IsOptional() @IsIn(["draft", "active", "closed"]) status?: "draft" | "active" | "closed";
}

export class GenerateAssessmentDto {
  @IsOptional() @IsString() jobId?: string;
  @IsOptional() @IsString() @MaxLength(160) name?: string;
  @IsOptional() @IsString() @MaxLength(80) difficulty?: string;
  @IsOptional() @IsString() assessmentId?: string;
}

export class UpdateQuestionDto {
  @IsOptional() @IsIn(["approved", "pending_review", "rejected"]) status?: string;
  @IsOptional() @IsString() @MaxLength(4000) prompt?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) options?: string[];
  @IsOptional() @IsString() @MaxLength(1000) answerKey?: string;
  @IsOptional() @IsString() @MaxLength(2000) explanation?: string;
  @IsOptional() @IsString() @MaxLength(120) category?: string;
  @IsOptional() @IsInt() @Min(1) marks?: number;
}

export class BookSlotDto {
  @IsString() applicationId!: string;
  @IsString() slotId!: string;
}

export class InstantSlotDto {
  @IsString() applicationId!: string;
}

export class StartExamDto {
  @IsString() applicationId!: string;
}

export class SaveAttemptDto {
  @IsOptional() answers?: Record<string, unknown>;
  @IsOptional() @IsArray() markedForReview?: number[];
  @IsOptional() @IsInt() @Min(1) currentQuestion?: number;
  @IsOptional() @IsInt() @Min(0) tabSwitches?: number;
}

export class SubmitAttemptDto {
  @IsOptional() answers?: Record<string, unknown>;
  @IsOptional() @IsInt() @Min(0) tabSwitches?: number;
}

export class CreateInterviewDto {
  @IsString() applicationId!: string;
  @IsString() @MaxLength(120) round!: string;
  @IsOptional() @IsString() @MaxLength(200) title?: string;
  @IsEmail() interviewerEmail!: string;
  @IsString() @MaxLength(160) interviewerName!: string;
  @IsISO8601() scheduledAt!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(15) durationMinutes?: number;
  @IsOptional() @IsString() @MaxLength(500) meetingUrl?: string;
}

export class SubmitScorecardDto {
  @IsOptional() ratings?: Record<string, string>;
  @IsOptional() @IsString() @MaxLength(4000) notes?: string;
  @IsOptional() @IsString() @MaxLength(40) recommendation?: string;
  @IsOptional() @IsIn(["draft", "submitted"]) status?: "draft" | "submitted";
}

export class HrEvaluationDto {
  @IsOptional() @IsString() @MaxLength(120) currentCtc?: string;
  @IsOptional() @IsString() @MaxLength(120) expectedCtc?: string;
  @IsOptional() @IsString() @MaxLength(160) noticePeriod?: string;
  @IsOptional() @IsString() @MaxLength(120) cultureAlignment?: string;
  @IsOptional() @IsString() @MaxLength(4000) notes?: string;
  @IsOptional() @IsBoolean() approve?: boolean;
}

export class GenerateOfferDto {
  @IsString() applicationId!: string;
  @IsNumber() @Min(0) baseAnnual!: number;
  @IsNumber() @Min(0) variableAnnual!: number;
  @IsString() @MaxLength(40) joiningDate!: string;
  @IsOptional() @IsString() @MaxLength(40) respondBy?: string;
  @IsOptional() @IsString() @MaxLength(160) company?: string;
  @IsOptional() @IsString() @MaxLength(160) location?: string;
  @IsOptional() @IsString() @MaxLength(120) refNumber?: string;
}

export class RespondOfferDto {
  @IsIn(["accept", "reject"]) action!: "accept" | "reject";
}

export class ShortlistDto {
  @IsOptional() @IsString() jobId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) count?: number;
}

export class InviteExamDto {
  @IsArray() @IsString({ each: true }) applicationIds!: string[];
}

export class CareerSettingsDto {
  @IsOptional() @IsBoolean() strictTabLock?: boolean;
  @IsOptional() @IsBoolean() autoCalibration?: boolean;
}
