# Admin session and organization access

The dashboard route guard and the backend checks serve separate purposes.

- The admin proxy redirects dashboard requests with no admin_jwt cookie to sign-in.
- The dashboard layout calls the backend me query to verify that the session is valid.
- Backend resolvers use JwtAuthGuard for signed-in access and RequireOrgGuard for operations that require an active organization.
- JwtAuthGuard verifies that the signed-in user still belongs to the organization in the session. Removing a membership invalidates access immediately.
- The sidebar controls navigation only. Every API handler and business operation still needs its own server-side authorization.

The app currently serves authenticated administrators. It does not implement per-role navigation permissions. Do not add Clerk organization hooks or client-side permission checks. Add staff roles only after the backend stores and verifies them.

## Demo routes

The in-memory starter user routes and selected demo pages are blocked in production by the Next.js proxy. They remain available in development for template work. They do not manage actual staff accounts.

## Adding an organization-scoped operation

1. Add the GraphQL field to its backend resolver.
2. Apply JwtAuthGuard and RequireOrgGuard.
3. Use the organization ID from CurrentUser in service queries and writes.
4. Add an admin feature API service and call it from its UI.
5. Test anonymous requests, membership checks and data isolation between organizations.
