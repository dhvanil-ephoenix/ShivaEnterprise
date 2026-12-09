import 'server-only';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { CLOUDINARY_HOST, isAllowedImageUrl } from '@/config/media';

const OG_FONTS_DIR = join(process.cwd(), 'src/assets/og/fonts');
const PUBLIC_ROOT = join(process.cwd(), 'public');
const MAX_REMOTE_IMAGE_BYTES = 5 * 1024 * 1024;

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600 | 700;
  style: 'normal';
}

export interface ResolvedOgPhoto {
  dataUri: string;
  isFallback: boolean;
}

let cachedFontsPromise: Promise<OgFont[]> | null = null;
let cachedLogoPromise: Promise<string> | null = null;
const publicDataUriCache = new Map<string, string>();

function bufferToArrayBuffer(buf: Buffer): ArrayBuffer {
  const copy = new Uint8Array(buf.byteLength);
  copy.set(buf);
  return copy.buffer;
}

export function loadOgFonts(): Promise<OgFont[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      const specs: Array<{ file: string; name: string; weight: 400 | 600 | 700 }> = [
        { file: 'Outfit-600.ttf', name: 'Outfit', weight: 600 },
        { file: 'Outfit-700.ttf', name: 'Outfit', weight: 700 },
        { file: 'PlusJakartaSans-400.ttf', name: 'Plus Jakarta Sans', weight: 400 },
        { file: 'PlusJakartaSans-600.ttf', name: 'Plus Jakarta Sans', weight: 600 },
        { file: 'PlusJakartaSans-700.ttf', name: 'Plus Jakarta Sans', weight: 700 },
      ];
      return Promise.all(
        specs.map(async (spec) => ({
          name: spec.name,
          data: bufferToArrayBuffer(await readFile(join(OG_FONTS_DIR, spec.file))),
          weight: spec.weight,
          style: 'normal' as const,
        })),
      );
    })();
  }
  return cachedFontsPromise;
}

export function loadOgLogoDataUri(): Promise<string> {
  if (!cachedLogoPromise) {
    cachedLogoPromise = (async () => {
      const logoBuf = await readFile(join(PUBLIC_ROOT, 'logo/shiva-enterprise-logo_PhotoGrid.png'));
      return `data:image/png;base64,${logoBuf.toString('base64')}`;
    })();
  }
  return cachedLogoPromise;
}

function detectSupportedImageMime(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/gif' | null {
  if (bytes.length < 4) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif';
  return null;
}

/**
 * Maps any machinery category/topic hint directly to existing repo JPG assets in public/images/blog/.
 */
export function fallbackPublicPathForHint(hint?: string | null): string {
  const key = (hint ?? '').toLowerCase();
  if (key.includes('excavator')) return 'images/blog/excavator-site.jpg';
  if (key.includes('backhoe')) return 'images/blog/topics/backhoe-loader.jpg';
  if (key.includes('loader')) return 'images/blog/topics/wheel-loader.jpg';
  if (key.includes('harvest')) return 'images/blog/wheat-harvest.jpg';
  if (key.includes('roller') || key.includes('rollar') || key.includes('compactor') || key.includes('grader')) {
    return 'images/blog/road-fleet.jpg';
  }
  if (key.includes('rice') || key.includes('transplanter')) return 'images/blog/rice-field.jpg';
  if (key.includes('tiller') || key.includes('rotavator')) return 'images/blog/topics/tiller.jpg';
  if (key.includes('implement')) return 'images/blog/topics/implement.jpg';
  return 'images/blog/topics/tractor.jpg';
}

export async function loadPublicPhotoDataUri(relativePath: string): Promise<string> {
  const cleanRel = relativePath.replace(/^\/+/, '').split('?')[0];
  const cached = publicDataUriCache.get(cleanRel);
  if (cached) return cached;

  const buf = await readFile(join(PUBLIC_ROOT, cleanRel));
  const mime = detectSupportedImageMime(buf) ?? 'image/jpeg';
  const uri = `data:${mime};base64,${buf.toString('base64')}`;
  publicDataUriCache.set(cleanRel, uri);
  return uri;
}

function toSatoriCompatibleCloudinaryUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname !== CLOUDINARY_HOST || !parsed.pathname.includes('/image/upload/')) {
      return rawUrl;
    }
    const marker = '/image/upload/';
    const idx = parsed.pathname.indexOf(marker);
    const prefix = parsed.pathname.slice(0, idx + marker.length);
    const tail = parsed.pathname.slice(idx + marker.length);
    const hasAlphaRemoval = tail.includes('e_background_removal') || tail.includes('e_bgremoval');
    const targetFormat = hasAlphaRemoval || /\.png(?:$|\/)/i.test(tail) ? 'f_png' : 'f_jpg';

    const segments = tail.split('/');
    const hasFormatTransform = segments.some((s) => /\bf_(?:auto|webp|avif)\b/.test(s));
    if (hasFormatTransform) {
      const updated = segments.map((s) =>
        s.replace(/\bf_(?:auto|webp|avif)\b/g, targetFormat).replace(/\bq_auto\b/g, 'q_85'),
      );
      parsed.pathname = `${prefix}${updated.join('/')}`;
      return parsed.toString();
    }

    parsed.pathname = `${prefix}c_limit,w_840,q_85,${targetFormat}/${tail}`;
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

async function resolveLocalPublicImage(relativePath: string): Promise<string | null> {
  const cleanRel = relativePath.replace(/^\/+/, '').split('?')[0];
  if (!cleanRel || cleanRel.includes('..')) return null;

  const fullPath = join(PUBLIC_ROOT, cleanRel);
  const ext = extname(cleanRel).toLowerCase();
  if ((ext === '.jpg' || ext === '.jpeg' || ext === '.png') && existsSync(fullPath)) {
    const buf = await readFile(fullPath);
    const mime = detectSupportedImageMime(buf);
    if (mime) {
      return `data:${mime};base64,${buf.toString('base64')}`;
    }
  }
  return null;
}

/**
 * Safely resolves any product/blog image into a Satori-compatible PNG/JPEG/GIF data URI,
 * falling back cleanly to existing public/images/blog/ JPG assets when unavailable or unsupported.
 */
export async function resolveOgPhoto(
  candidateUrl?: string | null,
  fallbackHint?: string | null,
): Promise<ResolvedOgPhoto> {
  const trimmed = candidateUrl?.trim();
  if (trimmed) {
    if (trimmed.startsWith('/')) {
      const localUri = await resolveLocalPublicImage(trimmed).catch(() => null);
      if (localUri) return { dataUri: localUri, isFallback: false };
    } else if (isAllowedImageUrl(trimmed)) {
      try {
        const targetUrl = toSatoriCompatibleCloudinaryUrl(trimmed);
        const res = await fetch(targetUrl, {
          signal: AbortSignal.timeout(4_000),
          redirect: 'manual',
          next: { revalidate: 3600 },
        });
        if (res.ok) {
          const contentLength = Number(res.headers.get('content-length') || 0);
          if (!contentLength || contentLength <= MAX_REMOTE_IMAGE_BYTES) {
            const arrayBuf = await res.arrayBuffer();
            if (arrayBuf.byteLength <= MAX_REMOTE_IMAGE_BYTES) {
              const bytes = new Uint8Array(arrayBuf);
              const mime = detectSupportedImageMime(bytes);
              if (mime) {
                return {
                  dataUri: `data:${mime};base64,${Buffer.from(arrayBuf).toString('base64')}`,
                  isFallback: false,
                };
              }
            }
          }
        }
      } catch {
        // Fall back gracefully to existing repo machinery photo
      }
    }
  }

  return {
    dataUri: await loadPublicPhotoDataUri(fallbackPublicPathForHint(fallbackHint)),
    isFallback: true,
  };
}
