import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set('x-site-language', request.nextUrl.pathname.startsWith('/gu') ? 'gu' : 'en');
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/', '/about', '/contact', '/gu', '/gu/about', '/gu/contact'] };
