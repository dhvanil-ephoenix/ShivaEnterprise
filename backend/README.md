# Shiva Enterprise backend

The NestJS service powers the admin dashboard and public website. Prisma reads and writes PostgreSQL, Cloudinary serves uploaded media, and the admin uses GraphQL for authentication and content management.

## Local development

From the repository root, run `pnpm install`. Copy [`.env.example`](.env.example) to `backend/.env` and set `DATABASE_URL`, `JWT_SECRET` and the Cloudinary credentials. The example sets port 4000 and includes the local admin origin. Set `CATALOG_ORGANIZATION_SLUG` to the organization the website should display.

For a new database, apply the checked in migrations from the backend folder.

~~~sh
pnpm exec prisma migrate deploy --config prisma7.config.ts
~~~

Start the backend from the repository root.

~~~sh
pnpm dev:backend
~~~

## Endpoints

| Route | Purpose |
| --- | --- |
| POST /graphql | Admin login and catalog, blog, and testimonial management |
| GET /api/catalog?org=<slug> | Published categories, brands, and products |
| GET /api/catalog/events?org=<slug> | Catalog updates over server sent events |
| GET /api/blog?org=<slug> | Published journal articles, topics, and page settings |
| GET /api/testimonials?org=<slug> | Testimonials displayed by the website |

The admin session uses an `HttpOnly` cookie. Set `ADMIN_ORIGIN` to the deployed admin origin. To refresh the public website cache after a save, set `FRONTEND_REVALIDATE_URL` to the website's `/api/revalidate-catalog` route and set the same `CATALOG_REVALIDATE_SECRET` on both services. Set `DATABASE_LISTENER_URL` to a direct PostgreSQL connection if the main connection uses a pooler that cannot support `LISTEN`.

## Checks and production build

Run these commands from the repository root.

~~~sh
pnpm --filter backend typecheck
pnpm --filter backend test
pnpm --filter backend test:e2e
pnpm build:backend
~~~

The E2E suite supplies test configuration and replaces Prisma with in-memory data. Run the production build with `pnpm --filter backend start:prod`.
