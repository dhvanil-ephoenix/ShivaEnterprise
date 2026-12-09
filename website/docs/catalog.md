# Live catalog

`src/lib/data.ts` obtains the public catalog from the backend's `/api/catalog` endpoint. Set `CATALOG_ORGANIZATION_SLUG` in the website environment to select the organization for its catalog, blog and testimonials. Set the variable in the backend environment to select the default organization for public requests that omit a slug. The backend owns an in-memory snapshot per organization, shared by the REST endpoint and GraphQL `publicCatalog` query. It returns published products for the resolved organization. The website does not bypass this cache with direct database queries. Public pages use Next.js ISR with no time-based expiry, so the rendered pages and catalog snapshot stay cached until an admin catalog change invalidates them.

`CatalogProvider` shares that snapshot across the website, navigation, search and gallery. The snapshot is cached by Next.js and served to page requests without calling the backend again. After a successful admin catalog mutation, the backend calls `/api/revalidate-catalog` with the shared server-only `CATALOG_REVALIDATE_SECRET`; the route verifies the bearer token, immediately expires the `public-catalog` cache tag and fetches one fresh backend snapshot to warm the cache. Next.js then regenerates each affected page when requested. Newly added dynamic slugs are generated on demand from the refreshed snapshot. There is no periodic browser polling or seed/mock fallback.

Successful category (including reorder), brand, series/model and product create/update/delete operations invalidate that organization's snapshot after the database write or transaction commits. Product changes include publication, images, specifications and brochures. The next request reloads the catalog; concurrent requests share that load. Requests overlapping a save cannot put old data back into the cache. The entire organization's snapshot is refreshed together so category counts, navigation and related product images remain consistent. A PostgreSQL `LISTEN`/`NOTIFY` channel broadcasts successful invalidations to other backend processes, so each process refreshes on its next request without adding a cache service or schema migration.

Snapshots have no time-based expiry or scheduled database refresh. A warm backend snapshot is reused until an admin mutation invalidates it; the backend webhook then refreshes the website's tagged snapshot once. Later public requests use the Next.js ISR cache without catalog-table reads. First use, process restart, deployment or cache eviction requires a load. Failed loads are not cached. Changes made directly in pgAdmin or import scripts do not trigger frontend revalidation and require explicit invalidation. Already-open browser tabs keep their current snapshot until navigation or refresh; no periodic polling is used.

The current PM2 setup uses one backend process (`backend/ecosystem.config.cjs` has `instances: 1`), and cache invalidations also propagate between processes through PostgreSQL notifications. Each process retains its own snapshot in memory; a warm read does not query the catalog tables. If a listener disconnects, its local cache is cleared and the listener reconnects with backoff. The listener uses `DATABASE_URL`, or optional `DATABASE_LISTENER_URL` when `DATABASE_URL` points to a transaction pooler that does not support session `LISTEN`. Direct pgAdmin or import-script writes do not publish notifications, so they still require a backend restart or an explicit invalidation. Admin queries remain uncached. The website revalidation endpoint is server-to-server only and protected by a shared bearer secret.

Configure `FRONTEND_REVALIDATE_URL` in the backend as the website's `/api/revalidate-catalog` URL, and set the same random 32-byte hex value as `CATALOG_REVALIDATE_SECRET` in both backend and website server environments. Generate a value with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it out of `NEXT_PUBLIC_*` variables and source control. The local development `.env` files can use `http://localhost:3002/api/revalidate-catalog` for the backend URL.

Website inquiry throttling and duplicate suppression use bounded per-process memory. The request IP headers must be overwritten by the trusted proxy. If the website is later run as multiple instances, configure a shared rate-limit store and trusted client-IP forwarding; the current in-memory limit is for a single website process.

Images use only saved `Media.externalUrl` or `Media.key` values; brand logos use `Brand.logoKey`. Category images come from media on their published descendant products. Never create a media URL from a product/category slug. Missing or failed media uses `SafeImage` / `NoImagePlaceholder`; missing text uses neutral availability copy. Categories currently have no description field in the backend schema.

Hero backgrounds, landscape artwork, decorative machinery scenes, company branding and other editorial design assets remain static. They must not serve as fallback product or category photos.

The homepage “Trusted Global Brands” section uses the live catalog brands and their saved logo URLs, shared with the brand directory. Unused local brand logos have been removed.

Configure `DATABASE_URL` in the backend and `NEXT_PUBLIC_API_URL` in the website; `BACKEND_API_URL` optionally overrides the server address. Do not put database credentials in a public environment variable.

Run `npm run check` in the website for type checks, catalog availability, media removal and recovery. In the backend, run `npm test` for persistence without time-based expiry, concurrent loads, invalidation after writes, failed writes and data mapping; run `npm run test:e2e` for HTTP/GraphQL integration with an isolated database mock. Build with `npm run build` in each folder, then start the backend with `npm run start:prod` and the website with `npm run start`.

After a backend build, `node scripts/verify-catalog-cache.mjs` runs a read-only smoke check against the configured database: initial load, 50 warm requests, in-memory invalidation, reload, and matching content hashes. It counts Prisma delegate calls (not individual SQL statements) and prints only counts and a content hash. pgAdmin graphs also include admin activity, monitoring and other sessions; they are not a direct count of website catalog queries.

## Product details

`/products/[slug]` renders individual products with `features/catalog/components/product-detail-view.tsx`. Existing category slugs at this route retain their category showcase. Product components and scoped styles stay in the catalog feature folder; the reusable gallery is `product-image-gallery.tsx`.

The catalog snapshot includes the backend's variant, colours, series and saved brochure URL alongside ordered images and grouped specifications. Optional sections only appear when their content exists. The gallery supports thumbnails, previous/next controls and an accessible native image dialog. Inquiry buttons use the existing inquiry context and contact configuration.

Product details follow catalog refreshes so removed images, edited specifications and unpublished products do not stay visible. Related products come from the same category and exclude the current product. There is no sample-data fallback.

## Category → company → model navigation

`/products` lists published models and supports category, brand, and text filters. A category filter includes its descendant models. Each model card opens the specification page at `/products/[slug]`.

Legacy category and brand collection URLs permanently redirect to the matching filters on `/products`. On the specification page, the category and brand appear as breadcrumb text. The Products breadcrumb returns to the full catalog.

`src/lib/catalog-navigation.ts` contains the shared grouping, links and model filters. `features/catalog/components/catalog-browser-view.tsx` and `catalog-browser.module.css` render the three levels with live images, counts, search and model filters. Company descriptions are not part of the backend schema; cards therefore show real model names and counts. `npm test` covers both catalog availability and category/company navigation.

