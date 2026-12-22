import type { AiConfig } from "./env";
import { InMemoryAiGuard } from "./rateLimit";

// OpenAI-compatible AI gateway (#19) — chat completions + tool_calls against
// any compatible upstream (OpenCode default). Bounded retries on 429/5xx and
// timeouts, fail-closed guards before upstream calls, and typed errors/logs
// that never contain the API key, Authorization header, or message content.

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
};

export type ToolDefinition = {
  type: "function";
  function: { name: string; description?: string; parameters: unknown };
};

export type ParsedToolCall = {
  id: string;
  name: string;
  argumentsRaw: string;
};

export type ChatResult = {
  content: string;
  toolCalls: ParsedToolCall[];
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
};

export class AiUpstreamError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`AI upstream returned HTTP ${status}.`);
    this.name = "AiUpstreamError";
    this.status = status;
  }
}

export class AiTimeoutError extends Error {
  constructor() {
    super("AI upstream request timed out.");
    this.name = "AiTimeoutError";
  }
}

export type UsageLogEntry = {
  sessionId: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  attempts: number;
};

export type GatewayDeps = {
  fetchFn?: typeof fetch;
  guard?: InMemoryAiGuard;
  sleep?: (ms: number) => Promise<void>;
  maxAttempts?: number;
  logUsage?: (entry: UsageLogEntry) => void;
};

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

type UpstreamResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        id?: string;
        function?: { name?: string; arguments?: string };
      }>;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
};

export class AiGateway {
  private readonly config: AiConfig;
  private readonly fetchFn: typeof fetch;
  private readonly guard: InMemoryAiGuard;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly maxAttempts: number;
  private readonly logUsage?: (entry: UsageLogEntry) => void;

  constructor(config: AiConfig, deps: GatewayDeps = {}) {
    this.config = config;
    this.fetchFn = deps.fetchFn ?? fetch;
    this.guard =
      deps.guard ??
      new InMemoryAiGuard({
        perMinute: config.rateLimitPerMinute,
        dailyBudget: config.dailyTokenBudget,
      });
    this.sleep = deps.sleep ?? defaultSleep;
    this.maxAttempts = Math.max(1, deps.maxAttempts ?? 3);
    this.logUsage = deps.logUsage;
  }

  async chat(args: {
    sessionId: string;
    messages: ChatMessage[];
    tools?: ToolDefinition[];
    temperature?: number;
  }): Promise<ChatResult> {
    // Fail closed BEFORE any upstream call (AC-3).
    this.guard.assertAllowed(args.sessionId);

    const url = `${this.config.baseUrl}/chat/completions`;
    const body = JSON.stringify({
      model: this.config.model,
      messages: args.messages,
      ...(args.tools && args.tools.length > 0 ? { tools: args.tools } : {}),
      temperature: args.temperature ?? 0.2,
    });

    const startedAt = Date.now();
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        const response = await this.fetchOnce(url, body);
        const result = await this.parseResponse(response);
        this.guard.recordUsage(result.usage.totalTokens);
        this.logUsage?.({
          sessionId: args.sessionId,
          model: this.config.model,
          ...result.usage,
          durationMs: Date.now() - startedAt,
          attempts: attempt,
        });
        return result;
      } catch (err) {
        lastError = err;
        const retryable =
          err instanceof AiTimeoutError ||
          (err instanceof AiUpstreamError &&
            (err.status === 429 || (err.status >= 500 && err.status <= 599)));
        if (!retryable || attempt === this.maxAttempts) throw err;
        await this.sleep(250 * 2 ** (attempt - 1));
      }
    }
    throw lastError;
  }

  private async fetchOnce(url: string, body: string): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      return await this.fetchFn(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body,
        signal: controller.signal,
      });
    } catch (err) {
      if (controller.signal.aborted) throw new AiTimeoutError();
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  private async parseResponse(response: Response): Promise<ChatResult> {
    if (!response.ok) {
      throw new AiUpstreamError(response.status);
    }
    let data: UpstreamResponse;
    try {
      data = (await response.json()) as UpstreamResponse;
    } catch {
      throw new AiUpstreamError(502);
    }
    const message = data.choices?.[0]?.message;
    const toolCalls: ParsedToolCall[] = (message?.tool_calls ?? [])
      .filter((call) => call.function?.name)
      .map((call, index) => ({
        id: call.id ?? `call-${index}`,
        name: call.function?.name as string,
        argumentsRaw: call.function?.arguments ?? "{}",
      }));
    const promptTokens = data.usage?.prompt_tokens ?? 0;
    const completionTokens = data.usage?.completion_tokens ?? 0;
    return {
      content: message?.content ?? "",
      toolCalls,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: data.usage?.total_tokens ?? promptTokens + completionTokens,
      },
    };
  }
}
