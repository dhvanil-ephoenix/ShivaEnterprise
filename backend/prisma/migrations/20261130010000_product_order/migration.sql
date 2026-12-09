DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'Product' AND column_name = 'sortOrder'
  ) THEN
    ALTER TABLE "Product" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 1;
    WITH ranked AS (
      SELECT id, (row_number() OVER (
        PARTITION BY "organizationId", "categoryId" ORDER BY lower(title), id
      ))::integer AS position FROM "Product"
    )
    UPDATE "Product" p SET "sortOrder" = ranked.position FROM ranked WHERE p.id = ranked.id;
  END IF;
END $$;
