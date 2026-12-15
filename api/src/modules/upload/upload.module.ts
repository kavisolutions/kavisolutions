import { Module } from "@nestjs/common";

import { StorageService } from "@/modules/upload/storage.service";
import { AvatarController } from "@/modules/upload/avatar.controller";
import { UploadController } from "@/modules/upload/upload.controller";

@Module({
  controllers: [UploadController, AvatarController],
  providers: [StorageService],
  exports: [StorageService],
})
export class UploadModule {}
