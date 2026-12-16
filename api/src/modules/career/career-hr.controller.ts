import { Body, Controller, Get, Param, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import type { SessionUser } from "@/auth/auth.types";
import { CurrentIsAdmin, CurrentUser } from "@/auth/auth.guard";
import { assertCareerRole } from "@/modules/career/career.constants";
import { CareerInterviewsService } from "@/modules/career/career-interviews.service";
import { GenerateOfferDto, HrEvaluationDto } from "@/modules/career/dto/career.dto";

@ApiTags("career-hr")
@Controller("career/hr")
@ApiBearerAuth()
export class CareerHrController {
  constructor(private readonly interviews: CareerInterviewsService) {}

  private requireHr(user: SessionUser | null, isAdmin: boolean): SessionUser {
    assertCareerRole(user, isAdmin, ["hr"]);
    return user as SessionUser;
  }

  @Get("overview")
  overview(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    this.requireHr(user, isAdmin);
    return this.interviews.hrOverview();
  }

  @Get("candidates")
  candidates(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    this.requireHr(user, isAdmin);
    return this.interviews.hrCandidates();
  }

  @Get("evaluations/:applicationId")
  evaluation(
    @Param("applicationId") applicationId: string,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    this.requireHr(user, isAdmin);
    return this.interviews.getHrEvaluation(applicationId);
  }

  @Put("evaluations/:applicationId")
  saveEvaluation(
    @Param("applicationId") applicationId: string,
    @Body() body: HrEvaluationDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    this.requireHr(user, isAdmin);
    return this.interviews.saveHrEvaluation(applicationId, body);
  }

  @Get("offers")
  offers(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    this.requireHr(user, isAdmin);
    return this.interviews.listOffers();
  }

  @Post("offers")
  generateOffer(
    @Body() body: GenerateOfferDto,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.interviews.generateOffer(this.requireHr(user, isAdmin), body);
  }

  @Post("offers/:id/dispatch")
  dispatchOffer(
    @Param("id") id: string,
    @CurrentUser() user: SessionUser | null,
    @CurrentIsAdmin() isAdmin: boolean,
  ) {
    return this.interviews.dispatchOffer(id, this.requireHr(user, isAdmin));
  }

  @Get("analytics")
  analytics(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    this.requireHr(user, isAdmin);
    return this.interviews.hrAnalytics();
  }
}
