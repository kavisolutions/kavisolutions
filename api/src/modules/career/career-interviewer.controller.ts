import { Body, Controller, Get, Param, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import type { SessionUser } from "@/auth/auth.types";
import { CurrentIsAdmin, CurrentUser } from "@/auth/auth.guard";
import { assertCareerRole } from "@/modules/career/career.constants";
import { CareerInterviewsService } from "@/modules/career/career-interviews.service";
import { SubmitScorecardDto } from "@/modules/career/dto/career.dto";

@ApiTags("career-interviewer")
@Controller("career/interviewer")
@ApiBearerAuth()
export class CareerInterviewerController {
  constructor(private readonly interviews: CareerInterviewsService) {}

  private requireInterviewer(user: SessionUser | null, isAdmin: boolean): SessionUser {
    assertCareerRole(user, isAdmin, ["interviewer"]);
    return user as SessionUser;
  }

  @Get("interviews")
  overview(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.interviews.interviewerInterviews(this.requireInterviewer(user, isAdmin));
  }

  @Get("candidates")
  candidates(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.interviews.interviewerCandidates(this.requireInterviewer(user, isAdmin));
  }

  @Get("evaluations/:interviewId")
  evaluation(
    @Param("interviewId") interviewId: string,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.interviews.getScorecard(this.requireInterviewer(user, isAdmin), interviewId);
  }

  @Put("evaluations/:interviewId")
  saveEvaluation(
    @Param("interviewId") interviewId: string,
    @Body() body: SubmitScorecardDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.interviews.saveScorecard(this.requireInterviewer(user, isAdmin), interviewId, body);
  }
}
