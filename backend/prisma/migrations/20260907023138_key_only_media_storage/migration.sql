-- Rename columns (data-preserving) instead of drop+add, since Brand.logoUrl/
-- Product.specPdfUrl/Media.url may hold real data that a plain add/drop would lose.

-- AlterTable
ALTER TABLE "Brand" RENAME COLUMN "logoUrl" TO "logoKey";

-- AlterTable
ALTER TABLE "Product" RENAME COLUMN "specPdfUrl" TO "specPdfKey";

-- AlterTable
ALTER TABLE "Media" RENAME COLUMN "url" TO "externalUrl";
ALTER TABLE "Media" ALTER COLUMN "externalUrl" DROP NOT NULL;
