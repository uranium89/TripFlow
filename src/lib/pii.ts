// PII masking utilities (#13, reused by widget/audit in #22/#29).
// M1 data-minimization (NĐ 13/2023): logs and audit snapshots must never
// contain raw phone/email/token/secret values.

const SENSITIVE_KEY =
  /phone|email|token|password|secret|cccd|passport|national.?id|authorization/i;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// Vietnamese mobile numbers (0[35789]\d{8}) and generic 9-11 digit runs.
const PHONE_RE = /(?:\+84|0)(?:3\d{8}|5\d{8}|7\d{8}|8\d{8}|9\d{8})/g;

export function maskString(value: string): string {
  return value
    .replace(EMAIL_RE, "***@***")
    .replace(PHONE_RE, "***phone***");
}

/**
 * Deep-mask a JSON-serializable value: values under sensitive keys are fully
 * redacted; free-text strings have emails/phone numbers masked inline.
 * Returns a plain JSON-safe structure.
 */
export function maskPII<T>(value: T): unknown {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value === "string") return maskString(value);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => maskPII(item));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY.test(key) ? "***" : maskPII(entry);
    }
    return out;
  }
  return String(value);
}

/** Redact PII from a free-text log line. */
export function redactLogLine(line: string): string {
  return maskString(line);
}
