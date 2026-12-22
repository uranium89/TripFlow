import type { ChatMessage, ChatResult } from "./gateway";
import { SYSTEM_PROMPT } from "./prompts/systemPrompt";
import type { AgentTool, ToolContext } from "./tools/types";

// Agent orchestrator (#20): bounded tool-call loop over the allowlisted
// registry. Model-supplied arguments are Zod-validated before execution
// (malformed args become a tool error result, never a crash or stack leak,
// AC-4). Unknown tool names are rejected the same way — the model cannot
// escape the allowlist (AC-1/AC-3).

export type GatewayLike = {
  chat(args: {
    sessionId: string;
    messages: ChatMessage[];
    tools?: import("./gateway").ToolDefinition[];
    temperature?: number;
  }): Promise<ChatResult>;
};

export type AgentTurnResult = {
  content: string;
  toolCallsExecuted: string[];
  totalTokens: number;
  hitToolCallLimit: boolean;
};

const TOOL_LIMIT_FALLBACK =
  "Xin lỗi bạn, tôi cần thêm thời gian kiểm tra thông tin này và đã chuyển nhân viên hỗ trợ. Nhân viên sẽ phản hồi bạn sớm.";

function parseArguments(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export async function runAgentTurn(args: {
  gateway: GatewayLike;
  tools: AgentTool<never>[];
  ctx: ToolContext;
  sessionId: string;
  history: ChatMessage[];
  maxToolCalls?: number;
}): Promise<AgentTurnResult> {
  const maxToolCalls = args.maxToolCalls ?? 5;
  const registry = new Map(args.tools.map((tool) => [tool.name, tool]));
  const definitions = args.tools.map((tool) => tool.definition);
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...args.history,
  ];
  const executed: string[] = [];
  let totalTokens = 0;
  let calls = 0;

  for (;;) {
    const result = await args.gateway.chat({
      sessionId: args.sessionId,
      messages,
      tools: definitions,
    });
    totalTokens += result.usage.totalTokens;

    if (result.toolCalls.length === 0) {
      return {
        content: result.content,
        toolCallsExecuted: executed,
        totalTokens,
        hitToolCallLimit: false,
      };
    }

    messages.push({
      role: "assistant",
      content: result.content,
      // tool_call_id linkage is carried via the tool messages below; the
      // gateway type keeps messages JSON-serializable.
    });

    for (const call of result.toolCalls) {
      calls++;
      if (calls > maxToolCalls) {
        return {
          content: TOOL_LIMIT_FALLBACK,
          toolCallsExecuted: executed,
          totalTokens,
          hitToolCallLimit: true,
        };
      }
      const tool = registry.get(call.name);
      if (!tool) {
        messages.push({
          role: "tool",
          content: JSON.stringify({
            error: "unknown_tool",
            message: `Tool '${call.name}' is not available. Use only provided tools.`,
          }),
          tool_call_id: call.id,
        });
        continue;
      }
      const parsedArgs = parseArguments(call.argumentsRaw);
      const validated = tool.schema.safeParse(parsedArgs);
      if (!validated.success) {
        messages.push({
          role: "tool",
          content: JSON.stringify({
            error: "invalid_arguments",
            message: validated.error.issues
              .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
              .join("; "),
          }),
          tool_call_id: call.id,
        });
        continue;
      }
      try {
        const output = await tool.execute(validated.data as never, args.ctx);
        executed.push(call.name);
        messages.push({
          role: "tool",
          content: JSON.stringify(output ?? {}),
          tool_call_id: call.id,
        });
      } catch {
        messages.push({
          role: "tool",
          content: JSON.stringify({ error: "tool_execution_failed" }),
          tool_call_id: call.id,
        });
      }
    }
  }
}
