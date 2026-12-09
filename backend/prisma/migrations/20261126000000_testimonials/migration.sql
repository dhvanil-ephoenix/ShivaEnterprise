CREATE TABLE "Testimonial" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "rating" INTEGER NOT NULL CHECK ("rating" BETWEEN 1 AND 5),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Testimonial_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE
);
CREATE INDEX "Testimonial_organizationId_createdAt_idx" ON "Testimonial"("organizationId", "createdAt");

INSERT INTO "Testimonial" ("id", "organizationId", "name", "location", "description", "rating", "updatedAt") SELECT md5(o."id" || 'existing-testimonial-1'), o."id", 'Tariq Al-Balushi', 'Muscat, Oman · Contractor', 'Sourced two CASE backhoe loaders for our Muscat project. Sea freight was on schedule and machines arrived in certified export condition.', 5, CURRENT_TIMESTAMP FROM "Organization" o WHERE o."slug" = 'shiva-enterprise';

INSERT INTO "Testimonial" ("id", "organizationId", "name", "location", "description", "rating", "updatedAt") SELECT md5(o."id" || 'existing-testimonial-2'), o."id", 'David Mwangi', 'Nairobi, Kenya · Fleet Manager', 'The engineering team provided complete live video walkarounds and hydraulic pressure tests before dispatch. Zero surprises at customs.', 5, CURRENT_TIMESTAMP FROM "Organization" o WHERE o."slug" = 'shiva-enterprise';

INSERT INTO "Testimonial" ("id", "organizationId", "name", "location", "description", "rating", "updatedAt") SELECT md5(o."id" || 'existing-testimonial-3'), o."id", 'Hannah Miller', 'Mombasa, Kenya · Agri Partner', 'We imported four John Deere tractors for our farm cooperative. Documentation, container lashing and transit insurance were top-notch.', 5, CURRENT_TIMESTAMP FROM "Organization" o WHERE o."slug" = 'shiva-enterprise';

INSERT INTO "Testimonial" ("id", "organizationId", "name", "location", "description", "rating", "updatedAt") SELECT md5(o."id" || 'existing-testimonial-4'), o."id", 'Arthur Davies', 'Tema, Ghana · Infrastructure Partner', 'Lead time was slightly extended during peak monsoon, but Shiva Enterprise kept us updated daily with container tracking and port clearance.', 4, CURRENT_TIMESTAMP FROM "Organization" o WHERE o."slug" = 'shiva-enterprise';

INSERT INTO "Testimonial" ("id", "organizationId", "name", "location", "description", "rating", "updatedAt") SELECT md5(o."id" || 'existing-testimonial-5'), o."id", 'Ibrahim Sissoko', 'Bamako, Mali · Equipment Importer', 'Transparent FOB pricing, instant CIF quotes, and reliable port handling. Shiva Enterprise has been our primary machinery partner for 3 years.', 5, CURRENT_TIMESTAMP FROM "Organization" o WHERE o."slug" = 'shiva-enterprise';

INSERT INTO "Testimonial" ("id", "organizationId", "name", "location", "description", "rating", "updatedAt") SELECT md5(o."id" || 'existing-testimonial-6'), o."id", 'Lucy Chen', 'Manila, Philippines · Project Director', 'Importing heavy machinery overseas is all about trust. Shiva Enterprise proved honest, responsive, and genuinely reliable from day one.', 5, CURRENT_TIMESTAMP FROM "Organization" o WHERE o."slug" = 'shiva-enterprise';
