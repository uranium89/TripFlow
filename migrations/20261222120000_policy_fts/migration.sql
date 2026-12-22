-- Policy FTS (#18): Vietnamese-friendly full-text search behind PolicyRetriever.
-- One-arg unaccent() is STABLE (not IMMUTABLE), so generated columns and
-- expression indexes need an IMMUTABLE wrapper (standard PG recipe: the result
-- depends only on the input text for the fixed default dictionary).
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION immutable_unaccent(text)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE STRICT
AS $$ SELECT unaccent($1) $$;

-- Replace the plain column added by policy_search_vector with a GENERATED one.
ALTER TABLE "PolicyDocument" DROP COLUMN "searchVector";
ALTER TABLE "PolicyDocument"
  ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (to_tsvector('simple', immutable_unaccent("title" || ' ' || "content"))) STORED;

CREATE INDEX "PolicyDocument_searchVector_gin"
  ON "PolicyDocument" USING GIN ("searchVector");
CREATE INDEX "PolicyDocument_title_trgm_gin"
  ON "PolicyDocument" USING GIN (immutable_unaccent("title") gin_trgm_ops);
CREATE INDEX "PolicyDocument_content_trgm_gin"
  ON "PolicyDocument" USING GIN (immutable_unaccent("content") gin_trgm_ops);
