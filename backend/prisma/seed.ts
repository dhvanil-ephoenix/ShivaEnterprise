import 'dotenv/config';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface, type Interface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import * as bcrypt from 'bcrypt';
import { v2 as cloudinary } from 'cloudinary';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { ProductDetail } from './seed-data-types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SEED_DATA_DIR = join(__dirname, 'seed-data');
const PRODUCTS_DIR = join(SEED_DATA_DIR, 'products');

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const DEFAULT_ORG_NAME = process.env.DEFAULT_ORG_NAME?.trim();

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const usedSlugs = new Set<string>();
function uniqueSlug(title: string): string {
  const base = slugify(title);
  let slug = base;
  let n = 1;
  while (usedSlugs.has(slug)) slug = `${base}-${++n}`;
  usedSlugs.add(slug);
  return slug;
}

/** Finds a slug that isn't taken yet, suffixing with -2, -3, ... on collision -
 * same idea organization.service.ts already uses for the app's own createOrganization
 * mutation, so a name collision here behaves the same way it does through the UI. */
async function uniqueOrganizationSlug(name: string): Promise<string> {
  const base = slugify(name);
  let slug = base;
  let n = 1;
  while (await prisma.organization.findUnique({ where: { slug } })) {
    slug = `${base}-${++n}`;
  }
  return slug;
}

const CREATE_NEW_ORG_LABEL = 'Create new organization';

/** Lists every existing organization and asks which one to seed into, instead of
 * always silently creating/reusing one hardcoded org. With zero orgs yet, the menu
 * degrades naturally to just the "create new" option. Set SEED_ORG_SLUG to skip
 * the prompt entirely (scripted/non-interactive runs). */
async function pickOrganization(rl: Interface): Promise<string> {
  const organizations = await prisma.organization.findMany({ orderBy: { name: 'asc' } });

  const forcedSlug = process.env.SEED_ORG_SLUG;
  if (forcedSlug) {
    const organization = organizations.find((o) => o.slug === forcedSlug);
    if (!organization) {
      throw new Error(`SEED_ORG_SLUG="${forcedSlug}" does not match any existing organization`);
    }
    console.log(`Seeding into: ${organization.name} (from SEED_ORG_SLUG)`);
    return organization.id;
  }

  console.log('\nOrganizations:');
  organizations.forEach((org, i) => console.log(`  ${i + 1}) ${org.name} (${org.slug})`));
  console.log(`  ${organizations.length + 1}) ${CREATE_NEW_ORG_LABEL}`);

  let choice: number | null = null;
  while (choice === null) {
    const answer = (await rl.question('Select an organization: ')).trim();
    const n = Number.parseInt(answer, 10);
    if (Number.isInteger(n) && n >= 1 && n <= organizations.length + 1) {
      choice = n;
    } else {
      console.log(`Please enter a number between 1 and ${organizations.length + 1}.`);
    }
  }

  if (choice <= organizations.length) {
    const organization = organizations[choice - 1];
    console.log(`Seeding into: ${organization.name}`);
    return organization.id;
  }

  const prompt = DEFAULT_ORG_NAME
    ? `Name for the new organization [${DEFAULT_ORG_NAME}]: `
    : 'Name for the new organization: ';
  const name = (await rl.question(prompt)).trim() || DEFAULT_ORG_NAME;
  if (!name || !slugify(name)) throw new Error('Enter an organization name that contains letters or numbers');
  const slug = await uniqueOrganizationSlug(name);
  const organization = await prisma.organization.create({ data: { name, slug } });
  console.log(`Created organization: ${organization.name}`);
  return organization.id;
}

type SeedMode = 'wipe' | 'upsert';

/** Asks whether to wipe the selected organization's existing catalog before
 * seeding, or leave it alone and only add products that don't already exist by
 * slug (the normal idempotent behavior every other function in this file already
 * uses). A real choice every run, not a one-time confirmation. Set SEED_MODE
 * ('wipe' | 'upsert') to skip the prompt entirely (scripted/non-interactive runs). */
async function pickSeedMode(rl: Interface): Promise<SeedMode> {
  const forcedMode = process.env.SEED_MODE;
  if (forcedMode === 'wipe' || forcedMode === 'upsert') {
    console.log(`Seed mode: ${forcedMode} (from SEED_MODE)`);
    return forcedMode;
  }

  console.log('\nSeed mode:');
  console.log('  1) Upsert (keep existing data, add/update only)');
  console.log(
    '  2) Wipe and reseed (DELETE all existing products/categories/brands for this organization first)'
  );

  let choice: number | null = null;
  while (choice === null) {
    const answer = (await rl.question('Select a mode: ')).trim();
    const n = Number.parseInt(answer, 10);
    if (n === 1 || n === 2) choice = n;
    else console.log('Please enter 1 or 2.');
  }
  return choice === 1 ? 'upsert' : 'wipe';
}

async function wipeOrganizationCatalog(organizationId: string) {
  const { count: productCount } = await prisma.product.deleteMany({ where: { organizationId } });
  const { count: brandCount } = await prisma.brand.deleteMany({ where: { organizationId } });

  const { count: categoryCount } = await prisma.category.deleteMany({ where: { organizationId } });

  console.log(`Wiped: ${productCount} products, ${brandCount} brands, ${categoryCount} categories`);
}

async function seedAdminUser(organizationId: string) {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in the environment to seed the bootstrap admin user');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash }
  });

  await prisma.orgMembership.upsert({
    where: { organizationId_userId: { organizationId, userId: admin.id } },
    update: {},
    create: { organizationId, userId: admin.id }
  });
  if (!admin.lastActiveOrganizationId) {
    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastActiveOrganizationId: organizationId } });
  }
  console.log(`Seeded admin user: ${email}`);
}

const importedBrands: Record<string, Record<string, string>> = JSON.parse(
  readFileSync(join(SEED_DATA_DIR, 'brand-by-category-path.json'), 'utf8')
);

function loadAllProductDetails(): ProductDetail[] {
  if (!existsSync(PRODUCTS_DIR)) return [];
  return readdirSync(PRODUCTS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(PRODUCTS_DIR, f), 'utf-8')) as ProductDetail);
}

let createdCount = 0;
let skippedCount = 0;
let noCategoryCount = 0;

/** Creates one product from its fully-scraped detail file, including its
 * category and brand, spec PDF, every slider image, and grouped spec sections.
 * Idempotent: skips entirely (no re-download/re-upload) if a product with the
 * same slug already exists — the check happens before any Cloudinary work, so an
 * 'upsert'-mode rerun costs nothing for products already seeded. */
async function upsertProductFromDetail(organizationId: string, detail: ProductDetail) {
  if (detail.categoryPath.length === 0 || !detail.title) {
    console.warn(`  ! skipping (no categoryPath/title): ${detail.title}`);
    noCategoryCount++;
    return;
  }

  const slug = uniqueSlug(detail.title);

  const existing = await prisma.product.findUnique({
    where: { organizationId_slug: { organizationId, slug } }
  });
  if (existing) {
    skippedCount++;
    return;
  }

  const [root, branch] = detail.categoryPath;
  const categorySlug = slugify(root.title);
  const categoryKey = { organizationId_slug: { organizationId, slug: categorySlug } };
  let category = await prisma.category.findUnique({ where: categoryKey });
  if (!category) {
    const last = await prisma.category.aggregate({ where: { organizationId }, _max: { sortOrder: true } });
    category = await prisma.category.create({
      data: { name: root.title, slug: categorySlug, organizationId, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
  }
  const brandName = branch && importedBrands[root.title]?.[branch.title];
  const membership = { connect: { id: category.id } };
  const brand = brandName ? await prisma.brand.upsert({
    where: { organizationId_slug: { organizationId, slug: slugify(brandName) } },
    update: { categories: membership },
    create: { name: brandName, slug: slugify(brandName), organizationId, categories: membership },
  }) : null;
  const last = await prisma.product.aggregate({ where: { categoryId: category.id }, _max: { sortOrder: true } });
  const specPdfKey = detail.specPdfKey;
  const imageKeys = [...detail.imageKeys];
  for (const name of detail.imageFiles ?? []) {
    const asset = await cloudinary.uploader.upload(join(SEED_DATA_DIR, 'product-media', name), {
      folder: 'shiva-catalog',
    });
    imageKeys.push(asset.public_id);
  }

  await prisma.product.create({
    data: {
      title: detail.title,
      slug,
      categoryId: category.id,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      brandId: brand?.id,
      organizationId,
      descriptionIntro: detail.descriptionIntro ?? null,
      specPdfKey,
      images: { create: imageKeys.map((key, i) => ({ key, sortOrder: i })) },
      specSections: {
        create: detail.specSections.map((section, sectionIndex) => ({
          name: section.name,
          sortOrder: sectionIndex,
          fields: {
            create: section.fields.map((field, fieldIndex) => ({
              key: field.key,
              value: field.value,
              sortOrder: fieldIndex
            }))
          }
        }))
      }
    }
  });
  createdCount++;
}

async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let organizationId: string;
  let mode: SeedMode;
  try {
    organizationId = await pickOrganization(rl);
    await seedAdminUser(organizationId);
    mode = await pickSeedMode(rl);
  } finally {
    rl.close();
  }

  if (mode === 'wipe') {
    await wipeOrganizationCatalog(organizationId);
  }

  const details = loadAllProductDetails();
  console.log(`Found ${details.length} scraped product detail files`);

  for (const detail of details) {
    await upsertProductFromDetail(organizationId, detail);
  }

  console.log(
    `Done: ${createdCount} created, ${skippedCount} already existed, ${noCategoryCount} skipped (no category path/title)`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
