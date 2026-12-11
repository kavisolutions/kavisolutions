import { Body, ConflictException, Controller, Get, Param, Patch, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { z } from "zod";

import { AdminOnly, Public, RequirePermission } from "@/auth/auth.decorators";
import { scriptSchema } from "@/modules/social-planner/script.generator";
import { SocialService } from "@/modules/social-planner/social-planner.service";

const seriesSchema = z.object({
  topic: z.string().min(2).max(120),
  audience: z.string().max(120).optional(),
  language: z.string().max(16).optional(),
  totalDays: z.coerce.number().int().min(1).max(365),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  videoLengthSeconds: z.coerce.number().int().min(15).max(180).optional(),
  voice: z.string().max(64).optional(),
  outline: z.array(z.string().min(1).max(160)).max(365).optional(),
  connectionIds: z.array(z.string().min(1).max(80)).max(50).optional(),
});

const manualItemSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  title: z.string().min(2).max(160),
  platforms: z.array(z.enum(["linkedin", "instagram", "facebook", "youtube"])).min(1),
  caption: z.string().min(1).max(5000),
  coverPath: z.string().max(2048).optional(),
  assetPath: z.string().max(2048).optional(),
  assetKind: z.enum(["image", "video"]).optional(),
  day: z.coerce.number().int().min(1).max(365).optional(),
  connectionIds: z.array(z.string().min(1).max(80)).max(50).optional(),
  captions: z
    .object({
      linkedin: z.string().max(5000).optional(),
      instagram: z.string().max(5000).optional(),
      facebook: z.string().max(5000).optional(),
      youtube: z.string().max(5000).optional(),
    })
    .optional(),
});

const festivalSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(2).max(120),
  region: z.string().max(80).optional(),
  greeting: z.string().max(400).optional(),
  theme: z.string().max(80).optional(),
  hashtags: z.array(z.string().max(80)).max(30).optional(),
  connectionIds: z.array(z.string().min(1).max(80)).max(50).optional(),
});

@ApiTags("social-planner")
@Controller("admin/social-planner")
@AdminOnly()
@RequirePermission("workspace.social")
@ApiBearerAuth()
export class SocialPlannerController {
  constructor(private readonly service: SocialService) {}

  @Get("overview")
  async overview() {
    return this.service.overview();
  }

  @Get("calendar")
  async calendar(@Query("from") from?: string, @Query("to") to?: string) {
    return { items: await this.service.listCalendar(from, to) };
  }

  @Get("series")
  async series() {
    return { series: await this.service.listSeries() };
  }

  @Get("series/:id")
  async seriesOne(@Param("id") id: string) {
    return this.service.getSeries(id);
  }

  @Post("series")
  async createSeries(@Body() body: unknown) {
    return this.service.createSeries(seriesSchema.parse(body));
  }

  @Post("series/:id/activate")
  async activateSeries(@Param("id") id: string) {
    return this.service.activateSeries(id);
  }

  @Get("jobs")
  async jobs() {
    return { jobs: await this.service.listJobs() };
  }

  @Post("calendar")
  async createManualItem(@Body() body: unknown) {
    return this.service.createManualItem(manualItemSchema.parse(body));
  }

  @Get("festivals")
  async festivals() {
    return { festivals: await this.service.listFestivals() };
  }

  @Post("festivals")
  async createFestival(@Body() body: unknown) {
    return this.service.createFestival(festivalSchema.parse(body));
  }

  @Post("festivals/:id/schedule")
  async scheduleFestival(@Param("id") id: string) {
    return this.service.scheduleFestival(id);
  }

  @Patch("calendar/:id/captions")
  async updateCaptions(@Param("id") id: string, @Body() body: unknown) {
    const parsed = z
      .object({
        captions: z.object({
          linkedin: z.string().max(5000).optional(),
          instagram: z.string().max(5000).optional(),
          facebook: z.string().max(5000).optional(),
        }),
      })
      .safeParse(body);
    if (!parsed.success) {
      throw new ConflictException(
        `Invalid captions: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`,
      );
    }
    return this.service.updateCaptions(id, parsed.data.captions);
  }

  @Patch("calendar/:id/assets")
  async updateAssets(@Param("id") id: string, @Body() body: unknown) {
    const parsed = z
      .object({
        coverPath: z.string().max(2048).nullable().optional(),
        assetPath: z.string().max(2048).nullable().optional(),
        assetKind: z.enum(["image", "video"]).optional(),
      })
      .safeParse(body);
    if (!parsed.success) {
      throw new ConflictException(
        `Invalid assets: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`,
      );
    }
    return this.service.updateAssets(id, parsed.data);
  }

  @Get("youtube/url")
  async youtubeUrl() {
    return { url: await this.service.youtubeAuthUrl() };
  }

  @Get("youtube/callback")
  @Public()
  async youtubeCallback(
    @Query("code") code?: string,
    @Query("state") state?: string,
    @Query("error") error?: string,
  ) {
    if (error || !code || !state) {
      return { ok: false, error: error ?? "missing code" };
    }
    return this.service.handleYoutubeCallback(code, state);
  }

  @Post("calendar/:id/regenerate")
  async regenerate(@Param("id") id: string) {
    return this.service.regenerateAssets(id);
  }

  @Put("calendar/:id/script")
  async saveScript(@Param("id") id: string, @Body() body: unknown) {
    const parsed = z
      .object({ script: scriptSchema, day: z.coerce.number().int().min(1).max(365).optional() })
      .safeParse(body);
    if (!parsed.success) {
      throw new ConflictException(
        `Invalid script: ${parsed.error.issues
          .map((issue) => `${issue.path.join(".")} ${issue.message}`)
          .join("; ")}`,
      );
    }
    return this.service.saveScript(id, parsed.data.script, parsed.data.day);
  }

  @Post("calendar/:id/script")
  async generateScript(@Param("id") id: string) {
    return this.service.generateScript(id);
  }

  @Post("calendar/:id/notify")
  async notify(@Param("id") id: string) {
    return this.service.notifyCalendar(id);
  }

  @Post("calendar/:id/approve")
  async approve(@Param("id") id: string) {
    return this.service.approveCalendar(id);
  }

  @Post("calendar/:id/reject")
  async reject(@Param("id") id: string) {
    return this.service.rejectCalendar(id);
  }

  @Post("calendar/:id/publish")
  async publish(@Param("id") id: string) {
    return this.service.publishCalendar(id);
  }
}

@ApiTags("social-planner")
@Controller("telegram/social-planner")
export class SocialPlannerTelegramController {
  constructor(private readonly service: SocialService) {}

  @Post("linkedin/:secret")
  @Public()
  async linkedin(@Param("secret") secret: string, @Body() body: unknown) {
    this.service.assertWebhook("linkedin", secret);
    return this.service.processTelegram(
      "linkedin",
      body as Parameters<SocialService["processTelegram"]>[1],
    );
  }

  @Post("video/:secret")
  @Public()
  async video(@Param("secret") secret: string, @Body() body: unknown) {
    this.service.assertWebhook("video", secret);
    return this.service.processTelegram(
      "video",
      body as Parameters<SocialService["processTelegram"]>[1],
    );
  }
}
