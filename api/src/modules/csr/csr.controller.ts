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
import { CreateCsrEnquiryDto } from "@/modules/csr/dto/csr-enquiry.dto";
import { LeadsService } from "@/modules/leads/leads.service";
import { SettingsService } from "@/modules/settings/settings.service";

@ApiTags("csr")
@Controller("csr")
export class CsrController {
  private readonly logger = new Logger(CsrController.name);

  constructor(
    private readonly settings: SettingsService,
    private readonly leads: LeadsService,
  ) {}

  @Post("enquiries")
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async enquiry(@Body() body: CreateCsrEnquiryDto) {
    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 200);
    const phone = sanitizeText(body.phone, 30);
    const organisation = sanitizeText(body.organisation, 200);
    const role = sanitizeText(body.role, 80);
    const focusArea = sanitizeText(body.focusArea, 160);
    const message = sanitizeText(body.message, 2000);

    if (!name || !email || !phone || !message) {
      throw new BadRequestException("Missing required fields");
    }

    await this.leads.captureBestEffort(
      {
        service: "csr",
        kind: role || "partner",
        name,
        email,
        phone,
        organisation,
        subject: focusArea || role || "CSR wing enquiry",
        message,
        source: "/csr",
      },
      "CSR wing enquiry",
    );

    const to = await this.settings.contactEmail();

    try {
      await sendProgrammeEnquiryEmail({
        programme: "Kavi CSR Wing",
        kind: role || "Partnership enquiry",
        name,
        email,
        phone,
        organisation: organisation || undefined,
        subject: focusArea || undefined,
        message,
        to,
      });
    } catch (error) {
      this.logger.error(
        `CSR wing enquiry mail failed: ${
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
