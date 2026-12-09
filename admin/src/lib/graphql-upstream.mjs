export function getGraphqlUpstream() {
  const origin = process.env.BACKEND_API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!origin || !/^https?:$/.test(new URL(origin).protocol)) {
    throw new Error('Configure BACKEND_API_URL or NEXT_PUBLIC_API_URL with an HTTP(S) origin');
  }
  return origin.replace(/\/+$/, '') + '/graphql';
}
export const sessionCookieName = 'admin_jwt';
