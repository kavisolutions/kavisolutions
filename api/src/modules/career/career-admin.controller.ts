import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import type { SessionUser } from "@/auth/auth.types";
import { AdminOnly, RequirePermission } from "@/auth/auth.decorators";
import { CurrentUser } from "@/auth/auth.guard";
import { CareerAssessmentsService } from "@/modules/career/career-assessments.service";
import { CareerInterviewsService } from "@/modules/career/career-interviews.service";
import { CareerJobsService } from "@/modules/career/career-jobs.service";
import {
  CareerSettingsDto,
  CreateInterviewDto,
  CreateJobDto,
  GenerateAssessmentDto,
  InviteExamDto,
  ShortlistDto,
  UpdateJobDto,
  UpdateQuestionDto,
} from "@/modules/career/dto/career.dto";

@ApiTags("career-admin")
@Controller("career/admin")
@AdminOnly()
@RequirePermission("service.career")
@ApiBearerAuth()
export class CareerAdminController {
  constructor(
    private readonly jobs: CareerJobsService,
    private readonly assessments: CareerAssessmentsService,
    private readonly interviews: CareerInterviewsService,
  ) {}

  @Get("dashboard")
  dashboard() {
    return this.jobs.adminDashboard();
  }

  @Get("jobs")
  listJobs() {
    return this.jobs.adminListJobs();
  }

  @Post("jobs")
  createJob(@Body() body: CreateJobDto) {
    return this.jobs.adminCreateJob(body);
  }

  @Patch("jobs/:id")
  updateJob(@Param("id") id: string, @Body() body: UpdateJobDto) {
    return this.jobs.adminUpdateJob(id, body);
  }

  @Delete("jobs/:id")
  deleteJob(@Param("id") id: string) {
    return this.jobs.adminDeleteJob(id);
  }

  @Get("candidates")
  candidates(
    @Query("search") search?: string,
    @Query("stage") stage?: string,
    @Query("jobId") jobId?: string,
  ) {
    return this.jobs.adminCandidates({ query: search, stage, jobId });
  }

  @Post("candidates/invite-exam")
  inviteExam(@Body() body: InviteExamDto) {
    return this.jobs.adminInviteToExam(body);
  }

  @Get("ranking")
  ranking(@Query("jobId") jobId?: string) {
    return this.jobs.adminRanking(jobId);
  }

  @Post("ranking/shortlist")
  shortlist(@Body() body: ShortlistDto) {
    return this.jobs.adminShortlist(body ?? {});
  }

  @Get("assessments")
  listAssessments() {
    return this.assessments.listAssessments();
  }

  @Post("assessments/generate")
  generateAssessment(@Body() body: GenerateAssessmentDto) {
    return this.assessments.generateAssessment(body ?? {});
  }

  @Get("assessments/:id")
  getAssessment(@Param("id") id: string) {
    return this.assessments.getAssessment(id);
  }

  @Patch("questions/:id")
  updateQuestion(@Param("id") id: string, @Body() body: UpdateQuestionDto) {
    return this.assessments.updateQuestion(id, body);
  }

  @Post("questions/:id/regenerate")
  regenerateQuestion(@Param("id") id: string) {
    return this.assessments.regenerateQuestion(id);
  }

  @Post("assessments/:id/publish")
  publishAssessment(@Param("id") id: string) {
    return this.assessments.publishAssessment(id);
  }

  @Get("exams/live")
  liveExams() {
    return this.assessments.liveMonitoring();
  }

  @Get("exams/slots")
  examSlots() {
    return this.assessments.adminListSlots();
  }

  @Post("exams/:attemptId/warn")
  warnAttempt(@Param("attemptId") attemptId: string) {
    return this.assessments.warnAttempt(attemptId);
  }

  @Get("interviews")
  interviewsOverview() {
    return this.interviews.adminInterviewsOverview();
  }

  @Post("interviews")
  createInterview(@Body() body: CreateInterviewDto) {
    return this.interviews.createInterview(body);
  }

  @Get("offers")
  offers() {
    return this.interviews.listOffers();
  }

  @Post("offers/:id/release")
  releaseOffer(@Param("id") id: string, @CurrentUser() user: SessionUser | null) {
    return this.interviews.dispatchOffer(id, user as SessionUser);
  }

  @Get("reports")
  reports() {
    return this.jobs.adminReports();
  }

  @Put("settings")
  updateSettings(@Body() body: CareerSettingsDto) {
    return this.jobs.updateCareerSettings(body);
  }
}
