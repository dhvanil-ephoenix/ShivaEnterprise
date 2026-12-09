BEGIN;
LOCK TABLE "Category", "Product", "Brand" IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE "_BrandCategories" (
  "A" text NOT NULL REFERENCES "Brand"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "B" text NOT NULL REFERENCES "Category"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "_BrandCategories_AB_pkey" PRIMARY KEY ("A", "B")
);
CREATE INDEX "_BrandCategories_B_index" ON "_BrandCategories"("B");

-- Track the original root and whether a removed category hid its products.
CREATE TEMP TABLE roots ON COMMIT DROP AS
WITH RECURSIVE tree AS (
  SELECT id, "organizationId", id AS root_id, name AS root_name,
         NULL::text AS branch_name, true AS branch_visible
  FROM "Category" WHERE "parentId" IS NULL
  UNION ALL
  SELECT c.id, c."organizationId", t.root_id, t.root_name,
         coalesce(t.branch_name, c.name), t.branch_visible AND c."isPublished"
  FROM "Category" c JOIN tree t ON c."parentId" = t.id AND c."organizationId" = t."organizationId"
)
SELECT * FROM tree;

DO $$ BEGIN
  IF (SELECT count(*) FROM roots) <> (SELECT count(*) FROM "Category") OR EXISTS (
    SELECT 1 FROM "Product" p
    JOIN roots r ON r.id = p."categoryId"
    LEFT JOIN "Brand" b ON b.id = p."brandId"
    WHERE p."organizationId" <> r."organizationId" OR p."organizationId" <> b."organizationId"
  ) THEN RAISE EXCEPTION 'Repair cyclic or cross-organization catalog references before flattening categories';
  END IF;
END $$;

-- Only known manufacturer paths from the bundled import become brands.
CREATE TEMP TABLE known_paths (root_name text, branch_name text, brand_name text) ON COMMIT DROP;
INSERT INTO known_paths VALUES
  ('backhoe loader', 'bull', 'Bull'),
  ('backhoe loader', 'case', 'CASE'),
  ('backhoe loader', 'cat', 'CAT'),
  ('backhoe loader', 'monituo terex', 'Monituo Terex'),
  ('excavator', 'hyundai hydraulic excavator', 'Hyundai'),
  ('excavator', 'jcb', 'JCB'),
  ('excavator', 'kobelco', 'Kobelco'),
  ('excavator', 'leeboy', 'Leeboy'),
  ('excavator', 'liugong', 'Liugong'),
  ('excavator', 'tata', 'Tata'),
  ('harvestor', 'kubota', 'Kubota'),
  ('harvestor', 'mahindra', 'Mahindra'),
  ('implement', 'agristar implements', 'Agristar'),
  ('implement', 'jcb implements', 'JCB'),
  ('rice transplanter', 'kubota', 'Kubota'),
  ('road rollar compactor', 'jcb', 'JCB'),
  ('tiller', 'kubota', 'Kubota'),
  ('tractor', 'deutz fahr tractor', 'Deutz Fahr'),
  ('tractor', 'gt series', 'Sonalika'),
  ('tractor', 'iseki tractor', 'ISEKI'),
  ('tractor', 'kubota tractor', 'Kubota'),
  ('tractor', 'mahindra tractor', 'Mahindra'),
  ('tractor', 'massey ferguson tractor', 'Massey Ferguson'),
  ('tractor', 'preet tractor', 'Preet'),
  ('tractor', 'rx series', 'Sonalika'),
  ('tractor', 'world trac series', 'Sonalika'),
  ('wheel loader', 'eimco elecon loader', 'Eimco Elecon'),
  ('wheel loader', 'jcb loader', 'JCB'),
  ('wheel loader', 'liugong loader', 'Liugong');

CREATE TEMP TABLE imported_brands ON COMMIT DROP AS
SELECT DISTINCT r."organizationId", k.brand_name,
       trim(both '-' FROM regexp_replace(lower(k.brand_name), '[^a-z0-9]+', '-', 'g')) AS slug
FROM roots r JOIN known_paths k ON lower(r.root_name) = k.root_name AND lower(r.branch_name) = k.branch_name;

INSERT INTO "Brand" (id, name, slug, "organizationId", "updatedAt")
SELECT gen_random_uuid()::text, i.brand_name, i.slug, i."organizationId", CURRENT_TIMESTAMP
FROM imported_brands i WHERE NOT EXISTS (
  SELECT 1 FROM "Brand" b WHERE b."organizationId" = i."organizationId"
  AND (lower(b.name) = lower(i.brand_name) OR b.slug = i.slug)
);

CREATE TEMP TABLE branch_brands ON COMMIT DROP AS
SELECT r.id, r.root_id, match.id AS brand_id
FROM roots r
LEFT JOIN known_paths k ON lower(r.root_name) = k.root_name AND lower(r.branch_name) = k.branch_name
JOIN LATERAL (
  SELECT b.id FROM "Brand" b WHERE b."organizationId" = r."organizationId"
  AND (lower(b.name) = lower(coalesce(k.brand_name, r.branch_name)) OR
       (k.brand_name IS NOT NULL AND b.slug = regexp_replace(lower(k.brand_name), '[^a-z0-9]+', '-', 'g')))
  ORDER BY (lower(b.name) = lower(coalesce(k.brand_name, r.branch_name))) DESC, b.id LIMIT 1
) match ON true;

UPDATE "Product" p SET "brandId" = bb.brand_id FROM branch_brands bb
WHERE p."categoryId" = bb.id AND p."brandId" IS NULL;

-- Preserve the previous display sequence when combining multiple order lists.
WITH positions AS (
  SELECT p.id, r.root_id, r.branch_visible,
         bool_or(p."categoryId" <> r.root_id) OVER (PARTITION BY r.root_id) AS merged,
         row_number() OVER (PARTITION BY r.root_id ORDER BY p."sortOrder", p.title, p.id)::integer AS position
  FROM "Product" p JOIN roots r ON p."categoryId" = r.id
)
UPDATE "Product" p SET "categoryId" = pos.root_id, "sortOrder" = pos.position,
       "isPublished" = p."isPublished" AND pos.branch_visible
FROM positions pos WHERE p.id = pos.id AND pos.merged;

INSERT INTO "_BrandCategories" ("A", "B")
SELECT brand_id, root_id FROM branch_brands
UNION SELECT "brandId", "categoryId" FROM "Product" WHERE "brandId" IS NOT NULL;

-- A known brand can remain assigned to its root category even when the old
-- hierarchy no longer contains a matching branch row (for example, Tractor / Deutz Fahr).
INSERT INTO "_BrandCategories" ("A", "B")
SELECT DISTINCT b.id, r.id
FROM "Category" r
JOIN known_paths k ON lower(r.name) = k.root_name
JOIN "Brand" b ON b."organizationId" = r."organizationId"
  AND (lower(b.name) = lower(k.brand_name)
    OR b.slug = regexp_replace(lower(k.brand_name), '[^a-z0-9]+', '-', 'g'))
WHERE r."parentId" IS NULL
ON CONFLICT DO NOTHING;

DELETE FROM "Category" WHERE "parentId" IS NOT NULL;
ALTER TABLE "Category" DROP COLUMN "parentId";
COMMIT;
