-- The legacy article referenced an illustration that the website no longer ships.
UPDATE "BlogArticle"
SET "coverImageKey" = '/images/blog/rice-field.jpg',
    "coverImageAlt" = 'Farmers planting rice seedlings in a flooded field',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE slug = 'paddy-field-equipment'
  AND "coverImageKey" = '/images/blog/rice-transplanter.svg';
