import { Global, Module } from "@nestjs/common";

import { AccessController } from "@/modules/access/access.controller";
import { AccessService } from "@/modules/access/access.service";

@Global()
@Module({
  controllers: [AccessController],
  providers: [AccessService],
  exports: [AccessService],
})
export class AccessModule {}
