import { GraphQLClient } from 'graphql-request';
import { getGraphqlUpstream, sessionCookieName } from './graphql-upstream.mjs';

const clientEndpoint =
  typeof window === 'undefined'
    ? getGraphqlUpstream()
    : new URL('/api/graphql', window.location.origin).href;
export const graphqlClient = new GraphQLClient(clientEndpoint, {
  credentials: 'same-origin'
});

/** Server-side client — `fetch` on the server has no browser cookie jar, so the incoming
 * request's cookies must be forwarded by hand. Use inside server components / route handlers. */
export async function getServerGraphqlClient() {
  const { cookies } = await import('next/headers');
  const session = (await cookies()).get(sessionCookieName);

  return new GraphQLClient(getGraphqlUpstream(), {
    cache: 'no-store',
    headers: session ? { cookie: `${sessionCookieName}=${encodeURIComponent(session.value)}` } : {}
  });
}
