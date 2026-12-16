import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";

import { OptionalAuth, Public } from "@/auth/auth.decorators";
import { CurrentUser } from "@/auth/auth.guard";
import type { SessionUser } from "@/auth/auth.types";
import { CareerJobsService } from "@/modules/career/career-jobs.service";
import { CreateApplicationDto } from "@/modules/career/dto/career.dto";

@ApiTags("career")
@Controller("career")
export class CareerPublicController {
  constructor(private readonly jobs: CareerJobsService) {}

  @Get("jobs")
  @Public()
  listJobs() {
    return this.jobs.listPublicJobs();
  }

  @Get("jobs/:slug")
  @Public()
  getJob(@Param("slug") slug: string) {
    return this.jobs.getPublicJob(slug);
  }

  @Post("applications")
  @OptionalAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  apply(@Body() body: CreateApplicationDto, @CurrentUser() user: SessionUser | null) {
    return this.jobs.createApplication(body, user);
  }
}
