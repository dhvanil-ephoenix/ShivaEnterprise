# Shiva Enterprise — Admin Panel

Catalog admin panel for Shiva Enterprise, built with Next.js 16, shadcn/ui, Tailwind CSS, and
TypeScript. Talks to the [`backend`](../backend) NestJS GraphQL API for categories, brands,
series, and products.

## Tech Stack

- Framework — Next.js 16 (App Router)
- Language — TypeScript
- Auth — self-hosted JWT (httpOnly cookie), backed by the `backend` service
- Data fetching — TanStack Query (server prefetch + hydration) against a GraphQL API
- Forms — TanStack Form + Zod
- Styling — Tailwind CSS v4
- Components — shadcn/ui on Base UI primitives
- Charts — Recharts

## Getting Started

```bash
pnpm install
pnpm dev:admin
```

From the repository root, copy `admin/.env.example` to `admin/.env.local`. Set `BACKEND_API_URL` or `NEXT_PUBLIC_API_URL` to the NestJS
origin. The admin forwards the HTTP-only admin_jwt cookie to /graphql. The backend checks
current organization membership for catalog, blog, testimonials and uploads.

For a local HTTP backend, configure `backend/.env` as described in the [backend guide](../backend/README.md).
`pnpm dev:admin` reuses a running backend or starts it and waits for GraphQL before starting Next.js.
It stops any backend it started when the admin exits. `pnpm dev:backend` also works independently.

## Project Structure

- `src/app` — routes (App Router)
- `src/features` — feature modules (categories, brands, products, auth, ...), each with its own
  `api/` (types, service, queries, mutations) and `components/`
- `src/components` — shared UI components and form field primitives
- `src/lib` — shared utilities (GraphQL client, query client, upload helper, ...)
