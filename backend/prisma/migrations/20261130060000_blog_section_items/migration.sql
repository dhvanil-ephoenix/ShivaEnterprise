BEGIN;

ALTER TABLE "BlogPageSettings"
  ADD COLUMN "blogArticleIds" TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN "latestBlogArticleIds" TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN "latestNewsArticleIds" TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN "newsQuestions" JSONB NOT NULL DEFAULT '[]';

-- Capture the published order previously rendered by the website.
UPDATE "BlogPageSettings" AS s SET
  "blogArticleIds" = ARRAY(
    SELECT id FROM "BlogArticle" WHERE "organizationId" = s."organizationId"
      AND type <> 'NEWS' AND status = 'PUBLISHED' AND ("publishedAt" IS NULL OR "publishedAt" <= CURRENT_TIMESTAMP)
    ORDER BY "publishedAt"::date DESC NULLS LAST, "sortOrder", id LIMIT 6
  ),
  "latestBlogArticleIds" = ARRAY(
    SELECT id FROM "BlogArticle" WHERE "organizationId" = s."organizationId"
      AND type <> 'NEWS' AND status = 'PUBLISHED' AND "publishedAt" <= CURRENT_TIMESTAMP
    ORDER BY "publishedAt"::date DESC, "sortOrder", id LIMIT s."latestBlogCount"
  ),
  "latestNewsArticleIds" = ARRAY(
    SELECT id FROM "BlogArticle" WHERE "organizationId" = s."organizationId"
      AND type = 'NEWS' AND status = 'PUBLISHED' AND ("publishedAt" IS NULL OR "publishedAt" <= CURRENT_TIMESTAMP)
    ORDER BY "sourceDate"::date DESC NULLS LAST, "sortOrder", id LIMIT s."latestNewsCount"
  );

COMMIT;
