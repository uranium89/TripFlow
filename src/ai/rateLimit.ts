// Abuse guards for the AI gateway (#19 AC-3): per-session sliding-window
// rate limit + global daily token budget. Rejection happens BEFORE any
// upstream call. In-memory per-process state is sufficient for the M1 pilot
// (single Fly machine); the interface allows a Redis swap later.

export class AiRateLimitedError extends Error {
  readonly status = 429;
  constructor() {
    super("AI request rate limit exceeded for this session.");
    this.name = "AiRateLimitedError";
  }
}

export class AiBudgetExceededError extends Error {
  readonly status = 429;
  constructor() {
    super("Daily AI token budget exceeded.");
    this.name = "AiBudgetExceededError";
  }
}

export class InMemoryAiGuard {
  private readonly perMinute: number;
  private readonly dailyBudget: number;
  private readonly now: () => number;
  private readonly windows = new Map<string, number[]>();
  private dayKey = "";
  private spentToday = 0;

  constructor(opts: {
    perMinute: number;
    dailyBudget: number;
    now?: () => number;
  }) {
    this.perMinute = opts.perMinute;
    this.dailyBudget = opts.dailyBudget;
    this.now = opts.now ?? Date.now;
  }

  private rollDay(): void {
    const key = new Date(this.now()).toISOString().slice(0, 10);
    if (key !== this.dayKey) {
      this.dayKey = key;
      this.spentToday = 0;
    }
  }

  /** Throws AiRateLimitedError / AiBudgetExceededError when over a limit. */
  assertAllowed(sessionId: string): void {
    this.rollDay();
    if (this.spentToday >= this.dailyBudget) {
      throw new AiBudgetExceededError();
    }
    const cutoff = this.now() - 60_000;
    const stamps = (this.windows.get(sessionId) ?? []).filter((t) => t > cutoff);
    if (stamps.length >= this.perMinute) {
      throw new AiRateLimitedError();
    }
    stamps.push(this.now());
    this.windows.set(sessionId, stamps);
  }

  /** Record actual usage after a successful upstream call. */
  recordUsage(totalTokens: number): void {
    this.rollDay();
    this.spentToday += Math.max(0, Math.trunc(totalTokens));
  }

  spentTokensToday(): number {
    this.rollDay();
    return this.spentToday;
  }
}
