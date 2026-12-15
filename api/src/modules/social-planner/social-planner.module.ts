import { Module } from "@nestjs/common";

import { ScriptGenerator } from "@/modules/social-planner/script.generator";
import { SocialPlannerController, SocialPlannerTelegramController } from "@/modules/social-planner/social-planner.controller";
import { SocialService } from "@/modules/social-planner/social-planner.service";
import { SocialPublisher } from "@/modules/social-planner/publisher";

@Module({
  controllers: [SocialPlannerController, SocialPlannerTelegramController],
  providers: [SocialService, ScriptGenerator, SocialPublisher],
})
export class SocialPlannerModule {}
