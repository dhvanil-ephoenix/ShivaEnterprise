import 'server-only';
import { CLOUDINARY_HOST } from '@/config/media';
import { cloudinaryCloudName } from '@/config/server';

/** Resolve saved media references; an unconfigured cloud produces no guessed URL. */
export function buildMediaUrl(media?: { externalUrl?: string | null; key?: string | null; } | null): string {
  const external = media?.externalUrl?.trim();
  if (external) return /^https?:\/\//i.test(external) ? external : '';
  const key = media?.key?.trim();
  if (!key) return '';
  if (/^https?:\/\//i.test(key)) return key;
  if (!cloudinaryCloudName) return '';
  return `https://${CLOUDINARY_HOST}/${cloudinaryCloudName}/image/upload/q_auto,f_auto/${key}`;
}
