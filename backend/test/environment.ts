import { randomUUID } from 'node:crypto';

// The E2E suite injects a memory-backed Prisma mock and signs uploads locally.
Object.assign(process.env, {
  DATABASE_URL: 'postgresql://localhost/test',
  JWT_SECRET: randomUUID(),
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'test-key',
  CLOUDINARY_API_SECRET: randomUUID(),
  CATALOG_ORGANIZATION_SLUG: 'test-org',
});
