-- Restore a missing relation table on an existing catalog. Keep the category
-- hierarchy and the existing Brand, Category, and Product rows intact.
DO $brand_category_repair$
BEGIN
  IF to_regclass('public."_BrandCategories"') IS NOT NULL THEN
    RETURN;
  END IF;

  LOCK TABLE public."Product" IN SHARE MODE;

  CREATE TABLE public."_BrandCategories" (
    "A" text NOT NULL REFERENCES public."Brand"(id) ON DELETE CASCADE ON UPDATE CASCADE,
    "B" text NOT NULL REFERENCES public."Category"(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_BrandCategories_AB_pkey" PRIMARY KEY ("A", "B")
  );
  CREATE INDEX "_BrandCategories_B_index" ON public."_BrandCategories"("B");

  INSERT INTO public."_BrandCategories" ("A", "B")
  SELECT DISTINCT b.id, c.id
  FROM public."Product" p
  JOIN public."Brand" b ON b.id = p."brandId" AND b."organizationId" = p."organizationId"
  JOIN public."Category" c ON c.id = p."categoryId" AND c."organizationId" = p."organizationId";
END;
$brand_category_repair$;
