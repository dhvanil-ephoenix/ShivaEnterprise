import { NextRequest } from 'next/server';
import { isAllowedImageUrl } from '@/config/media';

export const dynamic = 'force-dynamic';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl || !isAllowedImageUrl(targetUrl)) {
    return new Response('Unsupported image URL', { status: 400 });
  }

  try {
    let url = targetUrl;
    let res: Response | undefined;
    for (let redirect = 0; redirect <= 3; redirect += 1) {
      res = await fetch(url, {
        cache: 'force-cache',
        redirect: 'manual',
        signal: AbortSignal.timeout(10000),
      });
      if (![301, 302, 303, 307, 308].includes(res.status)) break;
      const location = res.headers.get('location');
      const nextUrl = location ? new URL(location, url).toString() : '';
      if (!isAllowedImageUrl(nextUrl)) {
        return new Response('Unsupported image redirect', { status: 400 });
      }
      url = nextUrl;
    }
    if (!res) return new Response('Image unavailable', { status: 502 });
    if (res.status >= 300 && res.status < 400) {
      return new Response('Too many image redirects', { status: 502 });
    }
    if (!res.ok) {
      return new Response(`Failed: ${res.status}`, { status: res.status });
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      return new Response('Expected an image', { status: 415 });
    }

    const contentLength = Number(res.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) {
      await res.body?.cancel();
      return new Response('Image is too large', { status: 413 });
    }

    if (!res.body) return new Response('Image unavailable', { status: 502 });
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_IMAGE_BYTES) {
          await reader.cancel();
          return new Response('Image is too large', { status: 413 });
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    const buffer = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return new Response(buffer, {
      headers: {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    });
  } catch {
    return new Response('Image unavailable', { status: 502 });
  }
}
