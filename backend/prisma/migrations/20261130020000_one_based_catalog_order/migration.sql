-- Catalog display order is one-based. Re-number every sibling/category group so
-- existing zeroes and duplicate legacy values become a stable unique sequence.
WITH ranked_categories AS (
  SELECT id, row_number() OVER (
    PARTITION BY "organizationId", "parentId"
    ORDER BY "sortOrder", lower(name), id
  )::integer AS position
  FROM "Category"
)
UPDATE "Category" AS category
SET "sortOrder" = ranked.position
FROM ranked_categories AS ranked
WHERE category.id = ranked.id;

WITH ranked_products AS (
  SELECT id, row_number() OVER (
    PARTITION BY "organizationId", "categoryId"
    ORDER BY "sortOrder", lower(title), id
  )::integer AS position
  FROM "Product"
)
UPDATE "Product" AS product
SET "sortOrder" = ranked.position
FROM ranked_products AS ranked
WHERE product.id = ranked.id;

ALTER TABLE "Category" ALTER COLUMN "sortOrder" SET DEFAULT 1;
ALTER TABLE "Product" ALTER COLUMN "sortOrder" SET DEFAULT 1;
