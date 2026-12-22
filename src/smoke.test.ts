import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Regression contract for #10 AC-2 / #12 CI: the committed env example must
// declare every required runtime variable (placeholders only, never values).
describe("env contract", () => {
  it("lists all required env vars in .env.example", () => {
    const envExample = readFileSync(
      new URL("../.env.example", import.meta.url),
      "utf8",
    );
    for (const key of [
      "DATABASE_URL",
      "AI_BASE_URL",
      "AI_API_KEY",
      "AI_MODEL",
      "SEPAY_WEBHOOK_SECRET",
      "WIDGET_SESSION_SECRET",
      "WIDGET_ALLOWED_ORIGINS",
      "VIETQR_BANK_BIN",
      "VIETQR_ACCOUNT_NO",
      "VIETQR_ACCOUNT_NAME",
      "SMTP_HOST",
    ]) {
      expect(envExample, `missing env var ${key}`).toContain(`${key}=`);
    }
  });
});
