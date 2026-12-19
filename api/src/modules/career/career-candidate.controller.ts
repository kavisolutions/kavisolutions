import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import type { SessionUser } from "@/auth/auth.types";
import { CurrentIsAdmin, CurrentUser } from "@/auth/auth.guard";
import { assertCareerRole } from "@/modules/career/career.constants";
import { CareerAssessmentsService } from "@/modules/career/career-assessments.service";
import { CareerInterviewsService } from "@/modules/career/career-interviews.service";
import { CareerJobsService } from "@/modules/career/career-jobs.service";
import {
  BookSlotDto,
  InstantSlotDto,
  RespondOfferDto,
  SaveAttemptDto,
  StartExamDto,
  SubmitAttemptDto,
  UpdateCandidateProfileDto,
} from "@/modules/career/dto/career.dto";

@ApiTags("career-candidate")
@Controller("career/candidate")
@ApiBearerAuth()
export class CareerCandidateController {
  constructor(
    private readonly jobs: CareerJobsService,
    private readonly assessments: CareerAssessmentsService,
    private readonly interviews: CareerInterviewsService,
  ) {}

  private requireCandidate(user: SessionUser | null, isAdmin: boolean): SessionUser {
    assertCareerRole(user, isAdmin, ["candidate"]);
    return user as SessionUser;
  }

  @Get("dashboard")
  dashboard(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.jobs.candidateDashboard(this.requireCandidate(user, isAdmin));
  }

  @Get("applications")
  applications(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.jobs.myApplications(this.requireCandidate(user, isAdmin));
  }

  @Get("profile")
  profile(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.jobs.getProfile(this.requireCandidate(user, isAdmin));
  }

  @Put("profile")
  updateProfile(
    @Body() body: UpdateCandidateProfileDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.jobs.updateProfile(this.requireCandidate(user, isAdmin), body);
  }

  @Get("notifications")
  notifications(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.jobs.candidateNotifications(this.requireCandidate(user, isAdmin));
  }

  @Get("slots")
  slots(
    @Query("applicationId") applicationId: string | undefined,
    @Query("assessmentId") assessmentId: string | undefined,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.listSlots(this.requireCandidate(user, isAdmin), applicationId, assessmentId);
  }

  @Post("slots/book")
  bookSlot(
    @Body() body: BookSlotDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.bookSlot(this.requireCandidate(user, isAdmin), body);
  }

  /* Instant exam window: creates a slot that is live now and books it, so the
     candidate can move straight to the instructions/exam without waiting for
     a scheduled date. */
  @Post("slots/instant")
  bookInstantSlot(
    @Body() body: InstantSlotDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.bookInstantSlot(this.requireCandidate(user, isAdmin), body.applicationId);
  }

  @Post("exams/start")
  startExam(
    @Body() body: StartExamDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.startExam(this.requireCandidate(user, isAdmin), body);
  }

  @Patch("exams/:attemptId/save")
  saveAttempt(
    @Param("attemptId") attemptId: string,
    @Body() body: SaveAttemptDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.saveAttempt(this.requireCandidate(user, isAdmin), attemptId, body);
  }

  @Post("exams/:attemptId/submit")
  submitAttempt(
    @Param("attemptId") attemptId: string,
    @Body() body: SubmitAttemptDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.submitAttempt(this.requireCandidate(user, isAdmin), attemptId, body);
  }

  @Get("assessments/results")
  results(
    @Query("applicationId") applicationId: string | undefined,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.assessments.candidateResults(this.requireCandidate(user, isAdmin), applicationId);
  }

  @Get("interviews")
  interviewsList(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.interviews.candidateInterviews(this.requireCandidate(user, isAdmin));
  }

  @Get("offers")
  offers(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.interviews.candidateOffers(this.requireCandidate(user, isAdmin));
  }

  @Post("offers/:offerId/respond")
  respondOffer(
    @Param("offerId") offerId: string,
    @Body() body: RespondOfferDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.interviews.respondOffer(this.requireCandidate(user, isAdmin), offerId, body);
  }
}
