import { Module } from "@nestjs/common";

import { CsrController } from "@/modules/csr/csr.controller";
import { LeadsModule } from "@/modules/leads/leads.module";
import { SettingsModule } from "@/modules/settings/settings.module";

@Module({
  imports: [SettingsModule, LeadsModule],
  controllers: [CsrController],
})
export class CsrModule {}
