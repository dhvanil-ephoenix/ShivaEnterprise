BEGIN;

SET LOCAL lock_timeout = '5s';
LOCK TABLE "BlogArticle", "BlogArticleSection", "BlogArticleTopic", "BlogPageSettings", "BlogTopic" IN SHARE ROW EXCLUSIVE MODE;

CREATE TYPE "BlogRowKind" AS ENUM ('ARTICLE', 'PAGE_SETTINGS');

CREATE TABLE "Blog" (LIKE "BlogArticle" INCLUDING DEFAULTS);

ALTER TABLE "Blog"
  ALTER COLUMN "title" SET DEFAULT '',
  ALTER COLUMN "summary" SET DEFAULT '',
  ADD COLUMN "kind" "BlogRowKind" NOT NULL DEFAULT 'ARTICLE',
  ADD COLUMN "sections" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "topics" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "headline" TEXT NOT NULL DEFAULT 'Blog',
  ADD COLUMN "intro" TEXT NOT NULL DEFAULT 'Shiva Enterprise supplies and exports farm and construction machinery from Gujarat. Explore our guides to choosing tractors, matching implements and comparing equipment for the jobsite.',
  ADD COLUMN "featuredButtonLabel" TEXT NOT NULL DEFAULT 'Featured articles',
  ADD COLUMN "featuredTitle" TEXT NOT NULL DEFAULT 'Featured Articles',
  ADD COLUMN "featuredDescription" TEXT NOT NULL DEFAULT 'Guides selected by the Shiva Enterprise team.',
  ADD COLUMN "spotlightTitle" TEXT NOT NULL DEFAULT 'Inside a backhoe loader enquiry',
  ADD COLUMN "spotlightModel" TEXT NOT NULL DEFAULT 'JCB 4DX',
  ADD COLUMN "spotlightArticleId" TEXT,
  ADD COLUMN "blogArticleIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "latestBlogArticleIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "latestNewsArticleIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "newsQuestions" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "featuredArticleIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "latestBlogsTitle" TEXT NOT NULL DEFAULT 'Latest Blog',
  ADD COLUMN "latestNewsTitle" TEXT NOT NULL DEFAULT 'Latest News',
  ADD COLUMN "latestNewsDescription" TEXT NOT NULL DEFAULT 'New machines, field technology and release dates from the manufacturers.',
  ADD COLUMN "latestBlogCount" INTEGER NOT NULL DEFAULT 4,
  ADD COLUMN "latestNewsCount" INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN "showTopicIndex" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "showSpotlight" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "showFeatured" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "showLatestBlogs" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "showLatestNews" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "topicCatalog" JSONB NOT NULL DEFAULT '[]',
  ADD CONSTRAINT "Blog_pkey" PRIMARY KEY ("id"),
  ADD CONSTRAINT "Blog_row_slug_check" CHECK (("kind" = 'PAGE_SETTINGS') = ("slug" = '')),
  ADD CONSTRAINT "Blog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Blog" (
  "id", "organizationId", "type", "status", "title", "slug", "previousSlugs", "sortOrder", "summary",
  "eyebrow", "displayDate", "readingMinutes", "editions", "coverImageKey", "coverImageAlt", "imagePosition",
  "publishedAt", "sourcePublisher", "sourceUrl", "sourceDate", "seoTitle", "seoDescription", "createdAt", "updatedAt", "sections", "topics"
)
SELECT
  article."id", article."organizationId", article."type", article."status", article."title", article."slug", article."previousSlugs", article."sortOrder", article."summary",
  article."eyebrow", article."displayDate", article."readingMinutes", article."editions", article."coverImageKey", article."coverImageAlt", article."imagePosition",
  article."publishedAt", article."sourcePublisher", article."sourceUrl", article."sourceDate", article."seoTitle", article."seoDescription", article."createdAt", article."updatedAt",
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id', section."id", 'title', section."title", 'body', section."body", 'sortOrder', section."sortOrder") ORDER BY section."sortOrder")
    FROM "BlogArticleSection" section WHERE section."articleId" = article."id"), '[]'::JSONB),
  ARRAY(SELECT topic."slug" FROM "BlogArticleTopic" link JOIN "BlogTopic" topic ON topic."id" = link."topicId"
    WHERE link."articleId" = article."id" ORDER BY link."sortOrder", link."topicId")
FROM "BlogArticle" article;

INSERT INTO "Blog" (
  "id", "organizationId", "kind", "slug", "eyebrow", "headline", "intro", "featuredButtonLabel",
  "featuredTitle", "featuredDescription", "spotlightTitle", "spotlightModel", "spotlightArticleId",
  "blogArticleIds", "latestBlogArticleIds", "latestNewsArticleIds", "newsQuestions", "featuredArticleIds",
  "latestBlogsTitle", "latestNewsTitle", "latestNewsDescription", "latestBlogCount", "latestNewsCount",
  "showTopicIndex", "showSpotlight", "showFeatured", "showLatestBlogs", "showLatestNews", "createdAt", "updatedAt"
)
SELECT
  "id", "organizationId", 'PAGE_SETTINGS', '', "eyebrow", "headline", "intro", "featuredButtonLabel",
  "featuredTitle", "featuredDescription", "spotlightTitle", "spotlightModel", "spotlightArticleId",
  "blogArticleIds", "latestBlogArticleIds", "latestNewsArticleIds", "newsQuestions", "featuredArticleIds",
  "latestBlogsTitle", "latestNewsTitle", "latestNewsDescription", "latestBlogCount", "latestNewsCount",
  "showTopicIndex", "showSpotlight", "showFeatured", "showLatestBlogs", "showLatestNews", "updatedAt", "updatedAt"
FROM "BlogPageSettings";

INSERT INTO "Blog" ("id", "organizationId", "kind", "slug", "eyebrow", "updatedAt")
SELECT 'blog-settings-' || topic."organizationId", topic."organizationId", 'PAGE_SETTINGS', '', 'Shiva Enterprise', CURRENT_TIMESTAMP
FROM (SELECT DISTINCT "organizationId" FROM "BlogTopic") topic
WHERE NOT EXISTS (SELECT 1 FROM "BlogPageSettings" settings WHERE settings."organizationId" = topic."organizationId");

UPDATE "Blog" AS blog
SET "topicCatalog" = catalog.topics
FROM (
  SELECT "organizationId", jsonb_agg(to_jsonb(topic) - 'organizationId' ORDER BY "sortOrder", "name", "id") AS topics
  FROM "BlogTopic" topic GROUP BY "organizationId"
) AS catalog
WHERE blog."kind" = 'PAGE_SETTINGS' AND blog."organizationId" = catalog."organizationId";

DO $$
BEGIN
  IF (SELECT count(*) FROM "Blog" WHERE "kind" = 'ARTICLE') <> (SELECT count(*) FROM "BlogArticle")
    OR (SELECT COALESCE(sum(jsonb_array_length("sections")), 0) FROM "Blog") <> (SELECT count(*) FROM "BlogArticleSection")
    OR (SELECT COALESCE(sum(cardinality("topics")), 0) FROM "Blog") <> (SELECT count(*) FROM "BlogArticleTopic")
    OR (SELECT COALESCE(sum(jsonb_array_length("topicCatalog")), 0) FROM "Blog") <> (SELECT count(*) FROM "BlogTopic")
    OR EXISTS (SELECT 1 FROM "BlogPageSettings" old LEFT JOIN "Blog" current ON old."id" = current."id" AND current."kind" = 'PAGE_SETTINGS' WHERE current."id" IS NULL)
  THEN
    RAISE EXCEPTION 'Blog consolidation did not preserve all source records';
  END IF;
END $$;

CREATE UNIQUE INDEX "Blog_organizationId_slug_key" ON "Blog"("organizationId", "slug");
CREATE UNIQUE INDEX "Blog_spotlightArticleId_key" ON "Blog"("spotlightArticleId");
CREATE INDEX "Blog_organizationId_kind_status_publishedAt_idx" ON "Blog"("organizationId", "kind", "status", "publishedAt");
CREATE INDEX "Blog_organizationId_kind_type_publishedAt_idx" ON "Blog"("organizationId", "kind", "type", "publishedAt");
ALTER TABLE "Blog" ADD CONSTRAINT "Blog_spotlightArticleId_fkey" FOREIGN KEY ("spotlightArticleId") REFERENCES "Blog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DROP TABLE "BlogArticleTopic", "BlogArticleSection", "BlogPageSettings", "BlogTopic", "BlogArticle";

COMMIT;
