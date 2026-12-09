import { NextResponse, type NextRequest } from 'next/server';

// Cheap presence check only — the cookie's validity is verified per-request via the
// `me` GraphQL query (see src/app/dashboard/layout.tsx). This just avoids rendering
// the dashboard shell for a request with no session cookie at all.
export default function proxy(request: NextRequest) {
  if (!request.cookies.has('admin_jwt')) {
    const signInUrl = new URL('/auth/sign-in', request.url);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/dashboard/:path*'
};
