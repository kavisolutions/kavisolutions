import { Module } from "@nestjs/common";

import { TalentController } from "@/modules/talent/talent.controller";
import { TalentService } from "@/modules/talent/talent.service";

@Module({
  controllers: [TalentController],
  providers: [TalentService],
  exports: [TalentService],
})
export class TalentModule {}
