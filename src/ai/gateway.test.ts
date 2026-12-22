import { describe, expect, it, vi } from "vitest";
import { AiConfigError, loadAiConfig } from "./env";
import { AiGateway, AiTimeoutError, AiUpstreamError } from "./gateway";
import { InMemoryAiGuard } from "./rateLimit";

const SECRET = "sk-test-secret-never-leak";

function config() {
  return loadAiConfig({
    AI_BASE_URL: "https://opencode.ai/inference/openai/v1",
    AI_API_KEY: SECRET,
    AI_MODEL: "test-model",
    AI_DAILY_TOKEN_BUDGET: "1000",
    AI_RATE_LIMIT_PER_MINUTE: "2",
  });
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const toolPayload = {
  choices: [
    {
      message: {
        content: null,
        tool_calls: [
          {
            id: "call_1",
            type: "function",
            function: {
              name: "searchTours",
              arguments: JSON.stringify({ category: "DOMESTIC" }),
            },
          },
        ],
      },
    },
  ],
  usage: { prompt_tokens: 11, completion_tokens: 7, total_tokens: 18 },
};

describe("AI gateway env (#19 AC-1)", () => {
  it("fails fast naming missing vars (never values) when key/model absent", () => {
    expect(() => loadAiConfig({})).toThrowError(AiConfigError);
    try {
      loadAiConfig({});
    } catch (err) {
      expect((err as Error).message).toContain("AI_API_KEY");
      expect((err as Error).message).toContain("AI_MODEL");
      expect((err as Error).message).not.toContain(SECRET);
    }
    expect(() =>
      loadAiConfig({ AI_API_KEY: SECRET, AI_MODEL: "m", AI_BASE_URL: "" }),
    ).toThrowError(/AI_BASE_URL/);
  });

  it("defaults base URL to OpenCode when unset", () => {
    const cfg = loadAiConfig({ AI_API_KEY: SECRET, AI_MODEL: "m" });
    expect(cfg.baseUrl).toBe("https://opencode.ai/inference/openai/v1");
  });
});

describe("AI gateway chat (#19)", () => {
  it("AC-2: parses tool_calls + usage from mocked upstream", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(toolPayload));
    const gateway = new AiGateway(config(), { fetchFn: fetchFn as typeof fetch });
    const result = await gateway.chat({
      sessionId: "s1",
      messages: [{ role: "user", content: "tour nội địa" }],
    });
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0].name).toBe("searchTours");
    expect(JSON.parse(result.toolCalls[0].argumentsRaw)).toEqual({
      category: "DOMESTIC",
    });
    expect(result.usage.totalTokens).toBe(18);
    const call = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    const headers = (call[1].headers ?? {}) as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${SECRET}`);
  });

  it("AC-3: rate-limited session is rejected WITHOUT calling upstream", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ choices: [{ message: { content: "ok" } }], usage: { total_tokens: 1 } }),
    );
    const gateway = new AiGateway(config(), {
      fetchFn: fetchFn as typeof fetch,
      guard: new InMemoryAiGuard({ perMinute: 2, dailyBudget: 1000 }),
    });
    await gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "a" }] });
    await gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "b" }] });
    await expect(
      gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "c" }] }),
    ).rejects.toThrowError(/rate limit/);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    // different session unaffected
    await gateway.chat({ sessionId: "s2", messages: [{ role: "user", content: "d" }] });
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it("AC-3: daily token budget blocks before upstream", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(toolPayload)); // 18 tokens
    const gateway = new AiGateway(config(), {
      fetchFn: fetchFn as typeof fetch,
      guard: new InMemoryAiGuard({ perMinute: 100, dailyBudget: 20 }),
      sleep: async () => {},
    });
    await gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "a" }] }); // 18 spent
    await gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "b" }] }); // 36 spent
    await expect(
      gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "c" }] }),
    ).rejects.toThrowError(/budget/);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("AC-4: retries 5xx with backoff then succeeds; typed error after bounds, no secret leaks", async () => {
    const logs: string[] = [];
    let calls = 0;
    const flaky = vi.fn(async () => {
      calls++;
      return calls < 3
        ? jsonResponse({ error: "boom" + SECRET }, 503)
        : jsonResponse({ choices: [{ message: { content: "recovered" } }], usage: { total_tokens: 3 } });
    });
    const gateway = new AiGateway(config(), {
      fetchFn: flaky as typeof fetch,
      sleep: async () => {},
      logUsage: (entry) => logs.push(JSON.stringify(entry)),
    });
    const ok = await gateway.chat({
      sessionId: "s1",
      messages: [{ role: "user", content: "hi" }],
    });
    expect(ok.content).toBe("recovered");
    expect(calls).toBe(3);

    const alwaysDown = vi.fn(async () => jsonResponse({ error: SECRET }, 500));
    const failing = new AiGateway(config(), {
      fetchFn: alwaysDown as typeof fetch,
      sleep: async () => {},
      maxAttempts: 3,
    });
    const err = await failing
      .chat({ sessionId: "s1", messages: [{ role: "user", content: "hi" }] })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AiUpstreamError);
    expect((err as Error).message).not.toContain(SECRET);
    expect(logs.join(" ")).not.toContain(SECRET);
    expect(alwaysDown).toHaveBeenCalledTimes(3);
  });

  it("AC-4: abort/timeout surfaces AiTimeoutError (bounded attempts)", async () => {
    const hanging = vi.fn(
      (_url: unknown, init?: { signal?: AbortSignal }) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
        }),
    );
    const cfg = loadAiConfig({
      AI_API_KEY: SECRET,
      AI_MODEL: "m",
      AI_TIMEOUT_MS: "20",
    });
    const gateway = new AiGateway(cfg, {
      fetchFn: hanging as unknown as typeof fetch,
      sleep: async () => {},
      maxAttempts: 2,
    });
    await expect(
      gateway.chat({ sessionId: "s1", messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toBeInstanceOf(AiTimeoutError);
    expect(hanging).toHaveBeenCalledTimes(2);
  });
});
