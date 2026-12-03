import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Response } from "express";

import { Public } from "@/auth/auth.decorators";
import { StorageService } from "@/modules/upload/storage.service";

@ApiTags("upload")
@Controller("avatars")
export class AvatarController {
  constructor(private readonly storage: StorageService) {}

  @Get(":userId/:file")
  @Public()
  async get(
    @Param("userId") userId: string,
    @Param("file") file: string,
    @Res() res: Response,
  ): Promise<void> {
    if (
      !userId ||
      !file ||
      userId.includes("..") ||
      file.includes("..") ||
      userId.includes("/") ||
      file.includes("/")
    ) {
      throw new BadRequestException("Invalid avatar path");
    }

    const avatar = await this.storage.getPublic(`${userId}/${file}`);
    if (!avatar) throw new NotFoundException("Avatar not found");

    res.setHeader("Content-Type", avatar.contentType);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(avatar.body);
  }
}
