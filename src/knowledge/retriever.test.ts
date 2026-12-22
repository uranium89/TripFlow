import { describe, expect, it } from "vitest";
import {
  createPgPolicyRetriever,
  type RawSqlExecutor,
} from "./retriever";

function recordingExecutor(rows: unknown[]) {
  const calls: { sql: string; values: unknown[] }[] = [];
  const executor: RawSqlExecutor = {
    $queryRaw: async <T>(
      strings: TemplateStringsArray,
      ...values: unknown[]
    ): Promise<T> => {
      calls.push({ sql: strings.join("?"), values });
      return rows as T;
    },
  };
  return { executor, calls };
}

describe("PgPolicyRetriever (#18)", () => {
  it("AC-2/AC-3: filters to active docs via parameterized SQL and maps hits", async () => {
    const { executor, calls } = recordingExecutor([
      {
        id: "p1",
        title: "Chính sách hủy tour",
        version: 2,
        category: "CANCELLATION",
        snippet: "…huy tour truoc 15 ngay…",
        rank: 0.42,
      },
    ]);
    const retriever = createPgPolicyRetriever(executor);
    const hits = await retriever.search("hủy tour", { limit: 3 });
    expect(hits).toHaveLength(1);
    expect(hits[0].title).toContain("hủy tour");
    expect(hits[0].version).toBe(2);
    expect(calls[0].sql).toContain(`"isActive" = true`);
    expect(calls[0].sql).toContain("immutable_unaccent");
    // query + limit are bound params, not interpolated into the SQL text
    expect(calls[0].values).toContain("hủy tour");
    expect(calls[0].values).toContain(3);
    expect(calls[0].sql).not.toContain("hủy tour");
  });

  it("SQL-injection payload stays a bound parameter (never interpolated)", async () => {
    const { executor, calls } = recordingExecutor([]);
    const retriever = createPgPolicyRetriever(executor);
    const payload = "'; DROP TABLE \"PolicyDocument\"; --";
    await retriever.search(payload);
    expect(calls[0].sql).not.toContain("DROP TABLE");
    expect(calls[0].values).toContain(payload);
  });

  it("empty query returns [] without hitting the database", async () => {
    const { executor, calls } = recordingExecutor([]);
    const retriever = createPgPolicyRetriever(executor);
    expect(await retriever.search("   ")).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});
