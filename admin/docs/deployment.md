# Admin and backend deployment

The admin runs as a Next.js process and calls the NestJS backend at /graphql. Browser requests go through the admin's same-origin /api/graphql proxy. The backend serves catalog and blog data to the public website and PostgreSQL stores managed content.

Use the root pnpm lockfile and monorepo commands. Build the backend and admin from the repository versions that are to be deployed. The PM2 files start the backend on port 4100 and admin on port 3100 by default. Set PORT before starting each app to override its default.

## Backend environment

Set DATABASE_URL, JWT_SECRET, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. Startup fails when any is missing. Set ADMIN_ORIGIN to the trusted admin browser origins, separated by commas. Use HTTPS for production endpoints. Set GRAPHQL_INTROSPECTION=true only when production schema introspection is needed.

## Admin environment

Copy admin/.env.example to the environment file used by the deployment. Set BACKEND_API_URL or NEXT_PUBLIC_API_URL to the backend HTTP(S) origin before building. BACKEND_API_URL is used by the server when supplied. NEXT_PUBLIC_API_URL is embedded during the Next.js build.

Set FRONTEND_REVALIDATE_URL and CATALOG_REVALIDATE_SECRET on the backend and website to refresh the public catalog after admin edits. Keep JWT, Cloudinary and email credentials in server-side secret storage.

## Docker

Build from the repository root so Docker can use the pnpm workspace lockfile.

```bash
docker build -f admin/Dockerfile -t shiva-admin .
```

Pass `BACKEND_API_URL` at runtime. Supply `NEXT_PUBLIC_API_URL`,
`NEXT_PUBLIC_APP_URL`, or `PUBLIC_WEBSITE_URL` as build arguments when the build
needs those origins.

## Release checks

1. Back up the database using the platform's normal retention process.
2. Build and test the backend, then deploy it.
3. Build and start the admin against the configured backend origin.
4. Sign in and check products, categories, blog editing and signed media upload with an authorized organization member.
5. Save one catalog change and confirm the website refreshes. Check an existing scheduled blog article at its release time.

The public contact form opens WhatsApp. The separate /api/send-email endpoint still sends mail when SMTP_USER, SMTP_PASS and TO_EMAIL are configured.

## Blog table consolidation

Migration `20261207030000_consolidate_blog` copies article IDs and slugs, sections,
topics, and page settings into `Blog` before removing the five legacy tables in
one transaction. Existing Latest Blog article links still resolve using the saved
placements. The Latest Blog section itself is no longer listed on the site or in
the Admin tabs.

Take a fresh Neon snapshot and coordinate the migration with the Render backend
release. The previous backend uses the five original tables, so do not apply this
migration while that version is expected to keep serving blog traffic. Review
`prisma migrate status` before deploying. If other migrations are pending, use a
release config with a migrations directory containing only this migration and
`migration_lock.toml` so it can be recorded without applying unrelated changes.
Then release the Website and Admin
on Vercel and check `/api/blog`, `/blogs`, existing article links, and Admin blog
editing. Rolling the backend back past this release also requires restoring the
legacy database schema and data.
