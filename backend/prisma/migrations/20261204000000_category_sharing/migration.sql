CREATE TABLE "CategoryShare" (
    "sourceCategoryId" TEXT NOT NULL,
    "targetCategoryId" TEXT NOT NULL,
    "targetCategoryIsMirror" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CategoryShare_pkey" PRIMARY KEY ("sourceCategoryId", "targetCategoryId")
);

CREATE UNIQUE INDEX "CategoryShare_targetCategoryId_key"
    ON "CategoryShare"("targetCategoryId");

CREATE INDEX "CategoryShare_sourceCategoryId_idx"
    ON "CategoryShare"("sourceCategoryId");

ALTER TABLE "CategoryShare"
    ADD CONSTRAINT "CategoryShare_sourceCategoryId_fkey"
    FOREIGN KEY ("sourceCategoryId") REFERENCES "Category"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CategoryShare"
    ADD CONSTRAINT "CategoryShare_targetCategoryId_fkey"
    FOREIGN KEY ("targetCategoryId") REFERENCES "Category"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
