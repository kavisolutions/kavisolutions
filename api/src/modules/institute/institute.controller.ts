import {
  BadRequestException,
  Body,
  Controller,
  Logger,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";

import { sendProgrammeEnquiryEmail } from "@/_shared/mailer";
import { sanitizeText } from "@/_shared/text";
import { Public } from "@/auth/auth.decorators";
import { CreateInstituteEnquiryDto } from "@/modules/institute/dto/institute-enquiry.dto";
import { LeadsService } from "@/modules/leads/leads.service";
import { SettingsService } from "@/modules/settings/settings.service";

@ApiTags("institute")
@Controller("institute")
export class InstituteController {
  private readonly logger = new Logger(InstituteController.name);

  constructor(
    private readonly settings: SettingsService,
    private readonly leads: LeadsService,
  ) {}

  @Post("enquiries")
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async enquiry(@Body() body: CreateInstituteEnquiryDto) {
    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 200);
    const phone = sanitizeText(body.phone, 30);
    const role = sanitizeText(body.role, 80);
    const stage = sanitizeText(body.stage, 120);
    const city = sanitizeText(body.city, 120);
    const organisation = sanitizeText(body.organisation, 160);
    const interestArea = sanitizeText(body.interestArea, 160);
    const message = sanitizeText(body.message, 2000);

    if (!name || !email || !phone || !message) {
      throw new BadRequestException("Missing required fields");
    }

    const subject = [stage, interestArea].filter(Boolean).join(" · ");
    await this.leads.captureBestEffort(
      {
        service: "institute",
        kind: role || "student",
        name,
        email,
        phone,
        organisation: [organisation, city].filter(Boolean).join(" · "),
        subject: subject || role || "Kavi Institute enquiry",
        message,
        source: "/institute",
      },
      "Kavi Institute enquiry",
    );

    const to = await this.settings.contactEmail();

    try {
      await sendProgrammeEnquiryEmail({
        programme: "Kavi Institute",
        kind: role || "Student / parent / institution enquiry",
        name,
        email,
        phone,
        organisation: [organisation, city].filter(Boolean).join(" · ") || undefined,
        subject: subject || undefined,
        message,
        to,
      });
    } catch (error) {
      this.logger.error(
        `Kavi Institute enquiry mail failed: ${
          error instanceof Error ? error.message : "unknown error"
        }`,
      );
      throw new ServiceUnavailableException(
        "Could not send your enquiry right now. Please email us directly.",
      );
    }

    return { success: true };
  }
}
