import { Module } from "@nestjs/common";

import { CareerAdminController } from "@/modules/career/career-admin.controller";
import { CareerAssessmentsService } from "@/modules/career/career-assessments.service";
import { CareerAuthController } from "@/modules/career/career-auth.controller";
import { CareerAuthService } from "@/modules/career/career-auth.service";
import { CareerCandidateController } from "@/modules/career/career-candidate.controller";
import { CareerHrController } from "@/modules/career/career-hr.controller";
import { CareerInterviewerController } from "@/modules/career/career-interviewer.controller";
import { CareerInterviewsService } from "@/modules/career/career-interviews.service";
import { CareerJobsService } from "@/modules/career/career-jobs.service";
import { CareerPublicController } from "@/modules/career/career-public.controller";
import { CareerQuestionAiService } from "@/modules/career/career-question-ai.service";

@Module({
  controllers: [
    CareerAuthController,
    CareerPublicController,
    CareerCandidateController,
    CareerAdminController,
    CareerInterviewerController,
    CareerHrController,
  ],
  providers: [
    CareerAuthService,
    CareerJobsService,
    CareerQuestionAiService,
    CareerAssessmentsService,
    CareerInterviewsService,
  ],
  exports: [CareerJobsService],
})
export class CareerModule {}
