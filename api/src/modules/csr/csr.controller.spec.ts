import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";

import { CsrController } from "@/modules/csr/csr.controller";
import type { LeadsService } from "@/modules/leads/leads.service";
import type { SettingsService } from "@/modules/settings/settings.service";

jest.mock("@/auth/auth.decorators", () => ({
  Public: () => () => undefined,
  AdminOnly: () => () => undefined,
  RequirePermission: () => () => undefined,
  OptionalAuth: () => () => undefined,
}));

jest.mock("@/_shared/mailer", () => ({
  sendProgrammeEnquiryEmail: jest.fn(),
}));

import { sendProgrammeEnquiryEmail } from "@/_shared/mailer";

const mockedSend = sendProgrammeEnquiryEmail as jest.MockedFunction<
  typeof sendProgrammeEnquiryEmail
>;

const build = () => {
  const settings = { contactEmail: jest.fn(async () => "support@kavisolutions.in") };
  const leads = { captureBestEffort: jest.fn(async () => undefined) };
  return {
    controller: new CsrController(
      settings as unknown as SettingsService,
      leads as unknown as LeadsService,
    ),
    leads,
  };
};

const valid = {
  name: "Ravi Kumar",
  email: "ravi@example.org",
  phone: "+919999900000",
  organisation: "Example Foundation",
  role: "NGO / social initiative",
  focusArea: "Education & employability",
  message: "We are looking for help with our digital presence and impact reporting.",
};

describe("CsrController.enquiry", () => {
  beforeEach(() => mockedSend.mockReset());

  it("sends a CSR enquiry and captures a lead", async () => {
    mockedSend.mockResolvedValue(undefined);
    const { controller, leads } = build();

    await expect(controller.enquiry(valid)).resolves.toEqual({ success: true });
    expect(mockedSend).toHaveBeenCalledWith(
      expect.objectContaining({
        programme: "Kavi CSR Wing",
        organisation: "Example Foundation",
        to: "support@kavisolutions.in",
      }),
    );
    expect(leads.captureBestEffort).toHaveBeenCalledWith(
      expect.objectContaining({ service: "csr", source: "/csr" }),
      "CSR wing enquiry",
    );
  });

  it("rejects blank required fields after trimming", async () => {
    const { controller } = build();
    await expect(controller.enquiry({ ...valid, message: "   " })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("returns 503 when mail delivery fails", async () => {
    mockedSend.mockRejectedValue(new Error("SMTP down"));
    const { controller } = build();
    await expect(controller.enquiry(valid)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
