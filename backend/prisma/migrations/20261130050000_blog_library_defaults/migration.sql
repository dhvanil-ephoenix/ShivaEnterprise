BEGIN;

-- Keep any copy the editor has already customized.
ALTER TABLE "BlogPageSettings" ALTER COLUMN "eyebrow" SET DEFAULT 'Shiva Enterprise';
UPDATE "BlogPageSettings" SET "eyebrow" = 'Shiva Enterprise' WHERE "organizationId" IN (SELECT id FROM "Organization" WHERE slug = 'shiva-enterprise') AND "eyebrow" = 'Machinery journal';

ALTER TABLE "BlogPageSettings" ALTER COLUMN "headline" SET DEFAULT 'Blog';
UPDATE "BlogPageSettings" SET "headline" = 'Blog' WHERE "organizationId" IN (SELECT id FROM "Organization" WHERE slug = 'shiva-enterprise') AND "headline" = 'Machinery, from field to site.';

ALTER TABLE "BlogPageSettings" ALTER COLUMN "intro" SET DEFAULT 'Shiva Enterprise supplies and exports farm and construction machinery from Gujarat. Explore our guides to choosing tractors, matching implements and comparing equipment for the jobsite.';
UPDATE "BlogPageSettings" SET "intro" = 'Shiva Enterprise supplies and exports farm and construction machinery from Gujarat. Explore our guides to choosing tractors, matching implements and comparing equipment for the jobsite.' WHERE "organizationId" IN (SELECT id FROM "Organization" WHERE slug = 'shiva-enterprise') AND "intro" = 'Practical reading for people choosing and sourcing agricultural and construction machinery.';

ALTER TABLE "BlogPageSettings" ALTER COLUMN "featuredTitle" SET DEFAULT 'Featured Articles';
UPDATE "BlogPageSettings" SET "featuredTitle" = 'Featured Articles' WHERE "organizationId" IN (SELECT id FROM "Organization" WHERE slug = 'shiva-enterprise') AND "featuredTitle" = 'Featured articles';

ALTER TABLE "BlogPageSettings" ALTER COLUMN "featuredDescription" SET DEFAULT 'Guides selected by the Shiva Enterprise team.';
UPDATE "BlogPageSettings" SET "featuredDescription" = 'Guides selected by the Shiva Enterprise team.' WHERE "organizationId" IN (SELECT id FROM "Organization" WHERE slug = 'shiva-enterprise') AND "featuredDescription" = 'Five machines at work. Open a photograph to read the story behind the job.';

ALTER TABLE "BlogPageSettings" ALTER COLUMN "latestBlogsTitle" SET DEFAULT 'Latest Blog';
UPDATE "BlogPageSettings" SET "latestBlogsTitle" = 'Latest Blog' WHERE "organizationId" IN (SELECT id FROM "Organization" WHERE slug = 'shiva-enterprise') AND "latestBlogsTitle" = 'Latest Blogs';

COMMIT;
