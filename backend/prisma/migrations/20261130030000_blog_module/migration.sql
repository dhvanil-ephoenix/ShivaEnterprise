BEGIN;

-- Some installations published articles from a JSON-backed table before this
-- migration existed. Keep the original rows and their indexes together.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'BlogArticle'
          AND column_name = 'content' AND data_type = 'jsonb'
    ) THEN
        CREATE SCHEMA IF NOT EXISTS shiva_blog_archive;
        ALTER TABLE "BlogArticle" SET SCHEMA shiva_blog_archive;
    END IF;
END $$;

CREATE TYPE "BlogArticleType" AS ENUM ('CATEGORY', 'PRODUCT', 'BRAND', 'NEWS');
CREATE TYPE "BlogArticleStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "BlogArticle" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "type" "BlogArticleType" NOT NULL DEFAULT 'CATEGORY',
    "status" "BlogArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "previousSlugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 1,
    "summary" TEXT NOT NULL,
    "coverImageKey" TEXT,
    "coverImageAlt" TEXT NOT NULL DEFAULT '',
    "imagePosition" TEXT NOT NULL DEFAULT 'center',
    "publishedAt" TIMESTAMP(3),
    "sourcePublisher" TEXT,
    "sourceUrl" TEXT,
    "sourceDate" TIMESTAMP(3),
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BlogArticle_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BlogArticleSection" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BlogArticleSection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BlogTopic" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "imageKey" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BlogTopic_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BlogArticleTopic" (
    "articleId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BlogArticleTopic_pkey" PRIMARY KEY ("articleId", "topicId")
);

CREATE TABLE "BlogPageSettings" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "eyebrow" TEXT NOT NULL DEFAULT 'Machinery journal',
    "headline" TEXT NOT NULL DEFAULT 'Machinery, from field to site.',
    "intro" TEXT NOT NULL DEFAULT 'Practical reading for people choosing and sourcing agricultural and construction machinery.',
    "featuredButtonLabel" TEXT NOT NULL DEFAULT 'Featured articles',
    "featuredTitle" TEXT NOT NULL DEFAULT 'Featured articles',
    "featuredDescription" TEXT NOT NULL DEFAULT 'Five machines at work. Open a photograph to read the story behind the job.',
    "spotlightTitle" TEXT NOT NULL DEFAULT 'Inside a backhoe loader enquiry',
    "spotlightModel" TEXT NOT NULL DEFAULT 'JCB 4DX',
    "spotlightArticleId" TEXT,
    "featuredArticleIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "latestBlogsTitle" TEXT NOT NULL DEFAULT 'Latest Blogs',
    "latestNewsTitle" TEXT NOT NULL DEFAULT 'Latest News',
    "latestNewsDescription" TEXT NOT NULL DEFAULT 'New machines, field technology and release dates from the manufacturers.',
    "latestBlogCount" INTEGER NOT NULL DEFAULT 4,
    "latestNewsCount" INTEGER NOT NULL DEFAULT 10,
    "showTopicIndex" BOOLEAN NOT NULL DEFAULT true,
    "showSpotlight" BOOLEAN NOT NULL DEFAULT true,
    "showFeatured" BOOLEAN NOT NULL DEFAULT true,
    "showLatestBlogs" BOOLEAN NOT NULL DEFAULT true,
    "showLatestNews" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BlogPageSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BlogArticle_organizationId_slug_key" ON "BlogArticle"("organizationId", "slug");
CREATE INDEX "BlogArticle_organizationId_status_publishedAt_idx" ON "BlogArticle"("organizationId", "status", "publishedAt");
CREATE INDEX "BlogArticle_organizationId_type_publishedAt_idx" ON "BlogArticle"("organizationId", "type", "publishedAt");
CREATE UNIQUE INDEX "BlogArticleSection_articleId_sortOrder_key" ON "BlogArticleSection"("articleId", "sortOrder");
CREATE INDEX "BlogArticleSection_articleId_idx" ON "BlogArticleSection"("articleId");
CREATE UNIQUE INDEX "BlogTopic_organizationId_slug_key" ON "BlogTopic"("organizationId", "slug");
CREATE INDEX "BlogTopic_organizationId_sortOrder_idx" ON "BlogTopic"("organizationId", "sortOrder");
CREATE INDEX "BlogArticleTopic_topicId_idx" ON "BlogArticleTopic"("topicId");
CREATE UNIQUE INDEX "BlogPageSettings_organizationId_key" ON "BlogPageSettings"("organizationId");
CREATE UNIQUE INDEX "BlogPageSettings_spotlightArticleId_key" ON "BlogPageSettings"("spotlightArticleId");

ALTER TABLE "BlogArticle" ADD CONSTRAINT "BlogArticle_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlogArticleSection" ADD CONSTRAINT "BlogArticleSection_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "BlogArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlogTopic" ADD CONSTRAINT "BlogTopic_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlogArticleTopic" ADD CONSTRAINT "BlogArticleTopic_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "BlogArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlogArticleTopic" ADD CONSTRAINT "BlogArticleTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "BlogTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlogPageSettings" ADD CONSTRAINT "BlogPageSettings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlogPageSettings" ADD CONSTRAINT "BlogPageSettings_spotlightArticleId_fkey" FOREIGN KEY ("spotlightArticleId") REFERENCES "BlogArticle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DO $$
BEGIN
    IF to_regclass('shiva_blog_archive."BlogArticle"') IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO "BlogArticle" (
        id, "organizationId", slug, "sortOrder", type, status, title, summary,
        "coverImageKey", "coverImageAlt", "imagePosition", "publishedAt",
        "sourcePublisher", "sourceUrl", "sourceDate", "updatedAt"
    )
    SELECT id, "organizationId", slug, "sortOrder", upper(content->>'kind')::"BlogArticleType",
           (CASE WHEN "isPublished" THEN 'PUBLISHED' ELSE 'DRAFT' END)::"BlogArticleStatus",
           content->>'title', content->>'summary', content->>'image', coalesce(content->>'imageAlt', ''),
           coalesce(content->>'imagePosition', 'center'),
           coalesce(content->>'publishedOn', content#>>'{release,date}')::date + time '12:00',
           content#>>'{release,publisher}', content#>>'{release,url}',
           (content#>>'{release,date}')::date + time '12:00', CURRENT_TIMESTAMP
    FROM shiva_blog_archive."BlogArticle";

    INSERT INTO "BlogArticleSection" (id, "articleId", title, body, "sortOrder")
    SELECT gen_random_uuid()::text, a.id, s.item->>'title', s.item->>'body', s.pos - 1
    FROM shiva_blog_archive."BlogArticle" a
    CROSS JOIN LATERAL jsonb_array_elements(a.content->'sections') WITH ORDINALITY s(item, pos);

    WITH defaults(slug, name, description, pos) AS (VALUES
        ('tractor', 'Tractor', 'Daily workload, implements and turning space.', 0),
        ('implement', 'Implement', 'Hitch, PTO and hydraulic connections.', 1),
        ('harvestor', 'Harvester', 'Crop, header width and unloading clearance.', 2),
        ('rice-transplanter', 'Rice Transplanter', 'Seedling trays, row spacing and planting patterns.', 3),
        ('tiller', 'Tiller', 'Soil conditions, attachments and working width.', 4),
        ('excavator', 'Excavator', 'Digging depth, working radius and site access.', 5),
        ('backhoe-loader', 'Backhoe Loader', 'Front-loading and rear digging on the same job.', 6),
        ('wheel-loader', 'Wheel Loader', 'Bucket choice, stockpile travel and truck heights.', 7),
        ('road-rollar-compactor', 'Road Roller Compactor', 'Surface material, drum width and edge clearance.', 8)
    ), topics AS (
        SELECT DISTINCT "organizationId", d.slug FROM shiva_blog_archive."BlogArticle" CROSS JOIN defaults d
        UNION
        SELECT "organizationId", jsonb_array_elements_text(content->'topics') FROM shiva_blog_archive."BlogArticle"
    )
    INSERT INTO "BlogTopic" (id, "organizationId", slug, name, description, "imageKey", "sortOrder", "updatedAt")
    SELECT gen_random_uuid()::text, t."organizationId", t.slug, coalesce(d.name, initcap(replace(t.slug, '-', ' '))),
           coalesce(d.description, ''), '/images/blog/topics/' || d.slug || '.jpg', coalesce(d.pos, 9), CURRENT_TIMESTAMP
    FROM topics t LEFT JOIN defaults d USING (slug);

    INSERT INTO "BlogArticleTopic" ("articleId", "topicId", "sortOrder")
    SELECT a.id, t.id, min(link.pos) - 1
    FROM shiva_blog_archive."BlogArticle" a
    CROSS JOIN LATERAL jsonb_array_elements_text(a.content->'topics') WITH ORDINALITY link(slug, pos)
    JOIN "BlogTopic" t ON t."organizationId" = a."organizationId" AND t.slug = link.slug
    GROUP BY a.id, t.id;

    INSERT INTO "BlogPageSettings" (id, "organizationId", "featuredArticleIds", "spotlightArticleId", "spotlightModel", "updatedAt")
    SELECT gen_random_uuid()::text, org."organizationId",
           ARRAY(SELECT id FROM shiva_blog_archive."BlogArticle" a
                 WHERE a."organizationId" = org."organizationId" AND "isPublished" AND content->>'placement' = 'gallery'
                 ORDER BY "sortOrder", id LIMIT 5),
           spot.id, coalesce(spot.label, ''), CURRENT_TIMESTAMP
    FROM (SELECT DISTINCT "organizationId" FROM shiva_blog_archive."BlogArticle") org
    LEFT JOIN LATERAL (
        SELECT id, content->>'spotlightLabel' AS label FROM shiva_blog_archive."BlogArticle" a
        WHERE a."organizationId" = org."organizationId" AND "isPublished" AND content->>'placement' = 'spotlight'
        ORDER BY "sortOrder", id LIMIT 1
    ) spot ON true;
END $$;

COMMIT;
