import { describe, expect, it } from "vitest";
import { maskPII, maskString, redactLogLine } from "./pii";

describe("PII masking (#13)", () => {
  it("redacts sensitive keys fully", () => {
    const out = maskPII({
      name: "Nguyen Van A",
      phone: "0901234567",
      email: "a@example.com",
      token: "secret-token",
      nested: { password: "hunter2", note: "ok" },
    }) as Record<string, unknown>;
    expect(out.phone).toBe("***");
    expect(out.email).toBe("***");
    expect(out.token).toBe("***");
    expect((out.nested as Record<string, unknown>).password).toBe("***");
    expect((out.nested as Record<string, unknown>).note).toBe("ok");
    expect(out.name).toBe("Nguyen Van A");
  });

  it("masks emails and VN phone numbers inline in free text", () => {
    const masked = maskString("Call 0901234567 or mail a@example.com now");
    expect(masked).not.toContain("0901234567");
    expect(masked).not.toContain("a@example.com");
    expect(redactLogLine("tel +84901234567")).not.toContain("901234567");
  });

  it("handles null/undefined/arrays", () => {
    expect(maskPII(null)).toBeNull();
    expect(maskPII(undefined)).toBeNull();
    expect(maskPII([{ phone: "0901234567" }])).toEqual([{ phone: "***" }]);
  });
});
