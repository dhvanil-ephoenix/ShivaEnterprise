import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { CatalogCacheInvalidationService } from '../src/catalog/catalog-cache-invalidation.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import cookieParser from 'cookie-parser';

describe('AppController (e2e)', () => {
  let app: INestApplication<Parameters<typeof request>[0]>;
  let token: string;
  let categories: Array<{ id: string; name: string; slug: string; parentId: null; sortOrder: number }>;
  let prisma: ReturnType<typeof makePrisma>;
  type Review = { id: string; organizationId: string; name: string; location: string; description: string; rating: number; imageKey?: string | null };
  let reviews: Review[];

  function makePrisma() {
    const categoriesTx = {
      $queryRaw: vi.fn(async () => []),
      categoryShare: { findMany: vi.fn(async () => []) },
      category: undefined as unknown as Record<string, ReturnType<typeof vi.fn>>,
      product: undefined as unknown as Record<string, ReturnType<typeof vi.fn>>,
    };
    const db = {
      adminUser: { findUnique: vi.fn(async () => ({ email: 'test@example.invalid', memberships: [{ organizationId: 'test-org' }] })) },
      organization: {
        findUnique: vi.fn(async () => ({ id: 'test-org' })),
        findFirst: vi.fn(async (): Promise<{ id: string } | null> => ({ id: 'test-org' })),
      },
      category: {
        findMany: vi.fn(async () => categories.map((category) => ({ ...category }))),
        findUnique: vi.fn(async ({ where }: { where: { organizationId_slug: { slug: string } } }) =>
          categories.find((category) => category.slug === where.organizationId_slug.slug) ?? null),
        findFirst: vi.fn(async ({ where }: { where: { id: string } }) => categories.find((category) => category.id === where.id) ?? null),
        count: vi.fn(async () => 0),
        aggregate: vi.fn(async () => ({ _max: { sortOrder: categories.reduce((max, category) => Math.max(max, category.sortOrder), 0) || null } })),
        create: vi.fn(async ({ data }: { data: { name: string; slug: string; organizationId: string } }) => {
          const category = { id: 'new-category', parentId: null, sortOrder: 0, ...data };
          categories.push(category);
          return category;
        }),
        delete: vi.fn(async ({ where }: { where: { id: string } }) => {
          categories = categories.filter((category) => category.id !== where.id);
          return { id: where.id };
        }),
      },
      categoryShare: categoriesTx.categoryShare,
      product: { findMany: vi.fn(async () => []), count: vi.fn(async () => 0), deleteMany: vi.fn(async () => ({ count: 0 })) },
      brand: { findMany: vi.fn(async () => []) },
      testimonial: {
        findMany: vi.fn(async ({ where }: { where: { organization?: { slug: string }; organizationId?: string } }) => {
          const organizationId = where.organizationId ?? where.organization?.slug;
          return reviews.filter(review => review.organizationId === organizationId);
        }),
        create: vi.fn(async ({ data }: { data: Omit<Review, 'id'> }) => {
          const review = { ...data, id: 'new-review' };
          reviews.push(review);
          return review;
        }),
        updateMany: vi.fn(async ({ where, data }: { where: Pick<Review, 'id' | 'organizationId'>; data: Partial<Review> }) => {
          const review = reviews.find(item => item.id === where.id && item.organizationId === where.organizationId);
          if (!review) return { count: 0 };
          Object.assign(review, data);
          return { count: 1 };
        }),
        findFirstOrThrow: vi.fn(async ({ where }: { where: Pick<Review, 'id' | 'organizationId'> }) =>
          reviews.find(item => item.id === where.id && item.organizationId === where.organizationId)),
      },
      $transaction: vi.fn((operation: (tx: typeof categoriesTx) => unknown) => operation(categoriesTx)),
    };
    categoriesTx.category = db.category;
    categoriesTx.product = db.product;
    return db;
  }

  beforeEach(async () => {
    categories = [];
    reviews = [];
    prisma = makePrisma();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService).useValue(prisma)
      .overrideProvider(CatalogCacheInvalidationService).useValue({
        notifyFrontendContentChanged: vi.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();
    token = app.get(JwtService).sign({ sub: 'test-admin', email: 'test@example.invalid', orgId: 'test-org' });
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('HTTP refreshes and GraphQL publicCatalog share one cached database load', async () => {
    const replies = await Promise.all(Array.from({ length: 20 }, () =>
      request(app.getHttpServer()).get('/api/catalog?org=test-org').expect(200)));
    expect(replies.every((reply) => reply.body.available)).toBe(true);
    expect(replies[0].headers['cache-control']).toBe('no-store');
    const graphql = await request(app.getHttpServer()).post('/graphql')
      .send({ query: '{ publicCatalog { available categories { id } } }' }).expect(200);
    expect(graphql.body.errors).toBeUndefined();
    expect(graphql.body.data.publicCatalog.available).toBe(true);
    expect(prisma.organization.findUnique).toHaveBeenCalledTimes(1);
    expect(prisma.organization.findUnique).toHaveBeenCalledWith({ where: { slug: 'test-org' } });
    expect(prisma.category.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.product.findMany).toHaveBeenCalledTimes(1);
  });

  it('authenticated admin create/delete updates the next public response; anonymous writes fail', async () => {
    const get = () => request(app.getHttpServer()).get('/api/catalog').expect(200);
    expect((await get()).body.categories).toHaveLength(0);
    const mutation = { query: 'mutation { createCategory(input: {name: "New category"}) { id name } }' };
    const anonymous = await request(app.getHttpServer()).post('/graphql').send(mutation);
    expect(anonymous.body.errors).toBeDefined();
    expect(prisma.category.create).not.toHaveBeenCalled();
    const created = await request(app.getHttpServer()).post('/graphql')
      .set('Cookie', `admin_jwt=${token}`).send(mutation).expect(200);
    expect(created.body.errors).toBeUndefined();
    expect((await get()).body.categories[0].name).toBe('New category');
    const deleted = await request(app.getHttpServer()).post('/graphql')
      .set('Cookie', `admin_jwt=${token}`)
      .send({ query: 'mutation { deleteCategory(id: "new-category") }' }).expect(200);
    expect(deleted.body.errors).toBeUndefined();
    expect((await get()).body.categories).toHaveLength(0);
    expect(prisma.category.findMany).toHaveBeenCalledTimes(3);
  });

  it('signs uploads only for a current member and refuses a revoked membership with the same cookie', async () => {
    const mutation = { query: 'mutation { requestUploadSignature(folder: "shiva-blog") { publicId signature } }' };
    const graphql = () => request(app.getHttpServer()).post('/graphql');
    expect((await graphql().send(mutation)).body.errors).toBeDefined();
    const accepted = await graphql().set('Cookie', 'admin_jwt=' + token).send(mutation);
    expect(accepted.body.data.requestUploadSignature.publicId).toMatch(/^shiva-blog\//);
    prisma.adminUser.findUnique.mockResolvedValue({ email: 'test@example.invalid', memberships: [] });
    const revoked = await graphql().set('Cookie', 'admin_jwt=' + token).send(mutation);
    expect(revoked.body.errors[0].message).toBe('No active organization');
  });

  it('serves the saved testimonial and its photo on the next uncached website read', async () => {
    reviews.push({
      id: 'review', organizationId: 'test-org', name: 'Customer', location: 'Gujarat',
      description: 'Original review', rating: 4,
    });
    const read = () => request(app.getHttpServer()).get('/api/testimonials?org=test-org').expect(200);
    expect((await read()).body[0]).toMatchObject({ description: 'Original review', imageUrl: null });

    const saved = await request(app.getHttpServer()).post('/graphql').set('Cookie', `admin_jwt=${token}`).send({
      query: `mutation { saveTestimonial(id: "review", input: {
        name: "Customer", location: "Gujarat", description: "Updated review", rating: 5,
        imageKey: "shiva-testimonials/12345678-1234-1234-1234-123456789abc"
      }) { id description imageUrl } }`,
    }).expect(200);
    expect(saved.body.errors).toBeUndefined();
    const response = await read();
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body[0]).toMatchObject({
      description: 'Updated review', rating: 5, imageUrl: saved.body.data.saveTestimonial.imageUrl,
    });
    expect(response.body[0].imageUrl).toContain('/shiva-testimonials/12345678-1234-1234-1234-123456789abc');
    expect((await request(app.getHttpServer()).get('/api/testimonials?org=other').expect(200)).body).toEqual([]);
  });

  it('publishes to the website when the admin is using another organization', async () => {
    prisma.adminUser.findUnique.mockResolvedValue({
      email: 'test@example.invalid', memberships: [{ organizationId: 'other' }],
    });
    const graphql = () => request(app.getHttpServer()).post('/graphql');
    const mutation = {
      query: `mutation { saveTestimonial(forWebsite: true, input: {
        name: "New customer", location: "Gujarat", description: "New customer review", rating: 5
      }) { id name description } }`,
    };

    expect((await graphql().send(mutation)).body.errors).toBeDefined();
    expect(prisma.testimonial.create).not.toHaveBeenCalled();

    const saved = await graphql().set('Cookie', `admin_jwt=${token}`).send(mutation).expect(200);
    const review = saved.body.data?.saveTestimonial;
    expect(review).toMatchObject({ id: 'new-review', description: 'New customer review' });
    const admin = await graphql().set('Cookie', `admin_jwt=${token}`)
      .send({ query: '{ site: testimonials(forWebsite: true) { id name description } active: testimonials { id } }' })
      .expect(200);
    expect(admin.body.data).toEqual({ site: [review], active: [] });
    expect(prisma.organization.findFirst).toHaveBeenCalledWith({
      where: { slug: 'test-org', memberships: { some: { userId: 'test-admin' } } },
      select: { id: true },
    });
    const website = await request(app.getHttpServer()).get('/api/testimonials?org=test-org').expect(200);
    expect(website.body[0]).toMatchObject(review);

    prisma.organization.findFirst.mockResolvedValue(null);
    const forbidden = await graphql().set('Cookie', `admin_jwt=${token}`).send(mutation).expect(200);
    expect(forbidden.body.errors[0].extensions.code).toBe('FORBIDDEN');
    expect(prisma.testimonial.create).toHaveBeenCalledTimes(1);
  });

  afterEach(async () => {
    await app.close();
  });
});
