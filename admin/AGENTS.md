# Shiva Enterprise admin development guide

## Project structure

This Next.js 16 App Router admin is part of the pnpm monorepo. It manages the live
catalog, blog and testimonials through the NestJS GraphQL backend, with PostgreSQL via
Prisma and Cloudinary for uploaded media.

- src/app contains route handlers, pages and layouts.
- src/features contains feature services, queries, forms and components.
- src/components contains shared UI, forms, navigation and layout.
- src/config/nav-config.ts drives the business sidebar and command menu.
- src/lib/graphql-client.ts provides browser and server GraphQL clients.
- src/lib/graphql-upstream.mjs resolves and validates the backend origin.
- src/lib/upload.ts requests signed Cloudinary uploads from the backend.

Use pnpm from the monorepo root. Admin commands are available through
pnpm --filter shiva-enterprise-admin dev, typecheck, lint and build.

## Authentication and authorization

The backend issues an httpOnly admin_jwt cookie. Browser GraphQL requests use the
same-origin /api/graphql proxy. Server components forward the cookie to the backend.
The dashboard layout verifies sessions through the me query. The backend checks current
database membership for organization-scoped operations on each request. Keep data
authorization in backend guards and services. Sidebar visibility alone is not security.

The proxy checks for a session cookie and redirects anonymous dashboard requests to
sign-in. Never trust cookie presence as proof of a valid session. Protect new API handlers
and mutations at the server boundary.

## Backend configuration

Copy admin/.env.example to admin/.env.local. Configure BACKEND_API_URL or
NEXT_PUBLIC_API_URL with the backend HTTP(S) origin. BACKEND_API_URL takes precedence.
Set the public catalog revalidation URL and matching secret in services that use them.
Keep passwords, signing keys and API secrets in server-only environment variables.

The backend requires DATABASE_URL, JWT_SECRET and Cloudinary credentials. Set ADMIN_ORIGIN
to each browser origin that needs credentialed access to the backend. GraphQL introspection
is disabled in production unless GRAPHQL_INTROSPECTION=true is explicitly set.

## Code and interface conventions

- Keep TypeScript strict and use the existing feature structure.
- Use server components by default. Add client components when state or browser APIs require them.
- Use the existing shared form, table, layout and UI primitives before adding another component system.
- Preserve established routes, user-visible copy and interactions unless the request requires a change.
- Keep database-backed catalog and blog values dynamic. Avoid replacing them with preview fixtures.
- Use the centralized Icons object from src/components/icons.tsx. Register new Tabler icons there.
- Route protected reads and writes through feature API services. Components should not import mock stores directly.

## Data services and testing

Feature services own API requests. Query options and key factories live in feature api
modules, and components use those functions rather than constructing GraphQL operations
inline. Keep query invalidation after successful mutations.

Run pnpm --filter shiva-enterprise-admin typecheck after changing the admin. Run
pnpm --filter shiva-enterprise-admin lint for lint checks and pnpm --filter
shiva-enterprise-admin build to verify the production app. Run the relevant backend or
website checks when changing an API contract. E2E tests should use injected test data and
must not run a destructive database seed.

## Next.js version guidance

This repository uses Next.js 16. Before changing routing, proxy, caching, image or
configuration APIs, read the matching guide in admin/node_modules/next/dist/docs. Preserve
the generated Next.js agent-rules block at the end of this file.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in node_modules/next/dist/docs/ (resolved from this file's directory; in monorepos the next package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by next dev — verify at node_modules/next/dist/server/lib/generate-agent-files.js. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
