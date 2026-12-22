// PolicyRetriever contract (#18). Callers (AI agent tools in #20) depend only
// on this interface — never on PostgreSQL FTS/trigram internals — so M2 can
// swap in a pgvector semantic implementation behind the same seam (AC-3).

export type PolicySearchHit = {
  id: string;
  title: string;
  version: number;
  category: string;
  snippet: string;
  score: number;
};

export type PolicySearchOptions = {
  limit?: number;
  category?: string;
};

export interface PolicyRetriever {
  search(query: string, options?: PolicySearchOptions): Promise<PolicySearchHit[]>;
}

/** Minimal structural executor (Prisma `$queryRaw` tagged-template subset). */
export type RawSqlExecutor = {
  $queryRaw: <T>(
    query: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<T>;
};

type HitRow = {
  id: string;
  title: string;
  version: number;
  category: string;
  snippet: string;
  rank: number;
};

/**
 * PostgreSQL implementation: FTS over a generated `searchVector`
 * (unaccent-normalized, so "huy tour" matches "hủy tour") with a pg_trgm
 * similarity fallback for typos/partial terms. Only ACTIVE documents are
 * returned (AC-2). All values are bound parameters via $queryRaw — never
 * interpolated (AC: injection safety, verified in tests).
 */
export function createPgPolicyRetriever(executor: RawSqlExecutor): PolicyRetriever {
  return {
    async search(query, options) {
      const trimmed = query.trim();
      if (trimmed === "") return [];
      const limit = Math.min(Math.max(options?.limit ?? 5, 1), 20);
      const category = options?.category;
      const rows =
        category !== undefined
          ? await executor.$queryRaw<HitRow[]>`
              WITH q AS (
                SELECT plainto_tsquery('simple', immutable_unaccent(${trimmed})) AS tsq
              )
              SELECT
                p.id AS id,
                p.title AS title,
                p.version AS version,
                p.category AS category,
                COALESCE(
                  ts_headline('simple', immutable_unaccent(p.content), q.tsq,
                               'MaxWords=35, MaxFragments=2, MinWords=5, ShortWord=2'),
                  ''
                ) AS snippet,
                ts_rank_cd(p."searchVector", q.tsq) AS rank
              FROM "PolicyDocument" p, q
              WHERE p."isActive" = true
                AND p.category = ${category}
                AND (
                  p."searchVector" @@ q.tsq
                  OR similarity(immutable_unaccent(p.title), immutable_unaccent(${trimmed})) > 0.15
                  OR similarity(immutable_unaccent(p.content), immutable_unaccent(${trimmed})) > 0.15
                )
              ORDER BY (p."searchVector" @@ q.tsq) DESC, rank DESC
              LIMIT ${limit}`
          : await executor.$queryRaw<HitRow[]>`
              WITH q AS (
                SELECT plainto_tsquery('simple', immutable_unaccent(${trimmed})) AS tsq
              )
              SELECT
                p.id AS id,
                p.title AS title,
                p.version AS version,
                p.category AS category,
                COALESCE(
                  ts_headline('simple', immutable_unaccent(p.content), q.tsq,
                               'MaxWords=35, MaxFragments=2, MinWords=5, ShortWord=2'),
                  ''
                ) AS snippet,
                ts_rank_cd(p."searchVector", q.tsq) AS rank
              FROM "PolicyDocument" p, q
              WHERE p."isActive" = true
                AND (
                  p."searchVector" @@ q.tsq
                  OR similarity(immutable_unaccent(p.title), immutable_unaccent(${trimmed})) > 0.15
                  OR similarity(immutable_unaccent(p.content), immutable_unaccent(${trimmed})) > 0.15
                )
              ORDER BY (p."searchVector" @@ q.tsq) DESC, rank DESC
              LIMIT ${limit}`;
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        version: row.version,
        category: row.category,
        snippet: row.snippet,
        score: Number(row.rank),
      }));
    },
  };
}
