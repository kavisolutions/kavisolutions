import { BadRequestException } from "@nestjs/common";

import { __talentTest } from "@/modules/talent/talent.service";

describe("talent service helpers", () => {
  it("canonicalises common skill aliases", () => {
    expect(__talentTest.canonicalSkill("React.js")).toBe("react");
    expect(__talentTest.canonicalSkill("NodeJS")).toBe("node");
    expect(__talentTest.canonicalSkill("Postgres")).toBe("postgresql");
    expect(__talentTest.canonicalSkill("TypeScript")).toBe("typescript");
  });

  it("reports validation issues as BadRequestException", () => {
    const failingSchema = {
      safeParse: () => ({
        success: false,
        error: { issues: [{ path: ["name"], message: "Required" }] },
      }),
    };

    expect(() => __talentTest.parseOrThrow(failingSchema as never, {})).toThrow(
      BadRequestException,
    );
  });

  it("returns parsed data for a valid schema result", () => {
    const passingSchema = {
      safeParse: () => ({ success: true, data: { name: "Asha" } }),
    };

    expect(__talentTest.parseOrThrow(passingSchema as never, {})).toEqual({ name: "Asha" });
  });
});
