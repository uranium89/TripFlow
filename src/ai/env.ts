// AI gateway configuration (#19). Read strictly from server env vars —
// never hardcode model names or keys. `AI_BASE_URL` defaults to the OpenCode
// inference endpoint; explicit empty/invalid values and missing required
// vars fail fast with the variable NAME only (never any value, AC-1/AC-4).

export const DEFAULT_AI_BASE_URL = "https://opencode.ai/inference/openai/v1";

export type AiConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  dailyTokenBudget: number;
  rateLimitPerMinute: number;
  timeoutMs: number;
};

export class AiConfigError extends Error {
  readonly missing: string[];
  constructor(missing: string[]) {
    super(
      `Missing/invalid AI configuration environment variable(s): ${missing.join(", ")}. ` +
        "See .env.example for the required contract.",
    );
    this.name = "AiConfigError";
    this.missing = missing;
  }
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function loadAiConfig(
  env: Record<string, string | undefined> = process.env,
): AiConfig {
  const missing: string[] = [];

  const baseUrlRaw = env.AI_BASE_URL;
  let baseUrl = DEFAULT_AI_BASE_URL;
  if (baseUrlRaw !== undefined) {
    if (baseUrlRaw.trim() === "") {
      missing.push("AI_BASE_URL");
    } else {
      try {
        const url = new URL(baseUrlRaw);
        const allowedProtocols = new Set(["http:", "https:"]);
        if (!allowedProtocols.has(url.protocol)) {
          missing.push("AI_BASE_URL");
        } else {
          baseUrl = baseUrlRaw.replace(/\/+$/, "");
        }
      } catch {
        missing.push("AI_BASE_URL");
      }
    }
  }

  const apiKey = env.AI_API_KEY?.trim() ?? "";
  if (apiKey.length === 0) missing.push("AI_API_KEY");

  const model = env.AI_MODEL?.trim() ?? "";
  if (model.length === 0) missing.push("AI_MODEL");

  if (missing.length > 0) throw new AiConfigError(missing);

  return {
    baseUrl,
    apiKey,
    model,
    dailyTokenBudget: parsePositiveInt(env.AI_DAILY_TOKEN_BUDGET, 1_000_000),
    rateLimitPerMinute: parsePositiveInt(env.AI_RATE_LIMIT_PER_MINUTE, 10),
    timeoutMs: parsePositiveInt(env.AI_TIMEOUT_MS, 15_000),
  };
}
