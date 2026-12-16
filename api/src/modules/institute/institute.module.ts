import { Module } from "@nestjs/common";

import { InstituteController } from "@/modules/institute/institute.controller";
import { LeadsModule } from "@/modules/leads/leads.module";
import { SettingsModule } from "@/modules/settings/settings.module";

@Module({
  imports: [SettingsModule, LeadsModule],
  controllers: [InstituteController],
})
export class InstituteModule {}
