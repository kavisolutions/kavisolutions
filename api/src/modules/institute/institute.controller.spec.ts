import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";

import { InstituteController } from "@/modules/institute/institute.controller";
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
    controller: new InstituteController(
      settings as unknown as SettingsService,
      leads as unknown as LeadsService,
    ),
    leads,
  };
};

const valid = {
  name: "Asha Rao",
  email: "asha@example.com",
  phone: "+919999900000",
  role: "Student",
  stage: "Postgraduate",
  city: "Hyderabad",
  interestArea: "Education & career guidance",
  message: "I need help choosing a career path after my masters degree.",
};

describe("InstituteController.enquiry", () => {
  beforeEach(() => mockedSend.mockReset());

  it("sends an institute enquiry and captures a lead", async () => {
    mockedSend.mockResolvedValue(undefined);
    const { controller, leads } = build();

    await expect(controller.enquiry(valid)).resolves.toEqual({ success: true });
    expect(mockedSend).toHaveBeenCalledWith(
      expect.objectContaining({
        programme: "Kavi Institute",
        email: "asha@example.com",
        to: "support@kavisolutions.in",
      }),
    );
    expect(leads.captureBestEffort).toHaveBeenCalledWith(
      expect.objectContaining({ service: "institute", source: "/institute" }),
      "Kavi Institute enquiry",
    );
  });

  it("trims submitted fields", async () => {
    mockedSend.mockResolvedValue(undefined);
    const { controller } = build();
    await controller.enquiry({ ...valid, name: "  Asha Rao  " });
    expect(mockedSend).toHaveBeenCalledWith(expect.objectContaining({ name: "Asha Rao" }));
  });

  it("rejects blank required fields after trimming", async () => {
    const { controller } = build();
    await expect(controller.enquiry({ ...valid, name: "   " })).rejects.toBeInstanceOf(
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
