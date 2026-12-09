CREATE TABLE IF NOT EXISTS "SharedHotProduct" (
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SharedHotProduct_pkey" PRIMARY KEY ("organizationId", "productId")
);

CREATE INDEX IF NOT EXISTS "SharedHotProduct_productId_idx" ON "SharedHotProduct"("productId");
