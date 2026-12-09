import { CLOUDINARY_HOST } from '@/config/media';

/** Return a size-limited transparent PNG URL for Cloudinary product renders. */
const isTransformationSegment = (segment: string) =>
  /^(?:a_|b_|bo_|c_|co_|dpr_|e_|f_|fl_|g_|h_|l_|o_|q_|r_|t_|u_|w_|x_|y_|z_|ar_)/.test(segment);

export function getTransparentProductImageUrl(
  src?: string | null,
  options: { forceBackgroundRemoval?: boolean; width?: number; } = {},
): string | undefined {
  if (!src) return undefined;

  try {
    const url = new URL(src);
    if (
      url.hostname !== CLOUDINARY_HOST ||
      !url.pathname.includes('/image/upload/')
    )
      return src;

    const width = Math.round(Math.max(96, Math.min(options.width ?? 1200, 1600)));

    // Preserve existing cutouts while limiting them to the size their UI slot needs.
    if (url.pathname.includes('e_background_removal')) {
      const segments = url.pathname.split('/');
      const removalIndex = segments.findIndex((segment) => segment.includes('e_background_removal'));
      let hasLimit = false;
      let hasQuality = false;
      for (let index = removalIndex + 1; index < segments.length && isTransformationSegment(segments[index]); index += 1) {
        segments[index] = segments[index].split(',').map((transform) => {
          if (transform.startsWith('c_limit')) {
            hasLimit = true;
            return `c_limit,w_${width}`;
          }
          if (transform.startsWith('w_')) return `w_${width}`;
          if (transform.startsWith('q_')) {
            hasQuality = true;
            return 'q_85';
          }
          if (transform.startsWith('f_auto')) return 'f_png';
          return transform;
        }).join(',');
      }
      if (!hasLimit) segments.splice(removalIndex + 1, 0, `c_limit,w_${width}`);
      if (!hasQuality) {
        segments.splice(removalIndex + 2, 0, 'q_85,f_png');
      } else if (!segments.some((segment) => segment.split(',').includes('f_png'))) {
        const qualityIndex = segments.findIndex((segment) => segment.split(',').includes('q_85'));
        segments[qualityIndex] = `${segments[qualityIndex]},f_png`;
      }
      url.pathname = segments.join('/');
      return url.toString();
    }

    const marker = '/image/upload/';
    const markerIndex = url.pathname.indexOf(marker);
    const tail = url.pathname.slice(markerIndex + marker.length);
    const segments = tail.split('/');
    const publicIdIndex = segments.findIndex((segment) => !isTransformationSegment(segment));
    const publicId = segments.slice(publicIdIndex < 0 ? segments.length : publicIdIndex).join('/');

    // Keep ordinary photography unchanged unless the caller identifies this as
    // a machinery image that should have its white backdrop removed.
    if (
      !options.forceBackgroundRemoval &&
      !/\.png(?:$|\/)/i.test(publicId)
    ) return src;

    // Product photos are commonly shot on a uniform white backdrop. The
    // uniform-color effect avoids the slower AI removal pass while preserving
    // the original machinery colors and returning a real alpha PNG.
    url.pathname = `${url.pathname.slice(0, markerIndex + marker.length)}e_bgremoval:white/c_limit,w_${width}/q_85/f_png/${publicId}`;
    return url.toString();
  } catch {
    return src;
  }
}

export function isPngProductImage(src?: string | null): boolean {
  if (!src) return false;
  try {
    const pathname = new URL(src).pathname;
    return /\.png(?:$|\/)/i.test(pathname) || pathname.split('/').some((part) => part.split(',').includes('f_png'));
  } catch {
    return /\.png(?:$|[?#])/i.test(src) || /(?:^|[/,])f_png(?:$|[/,])/i.test(src);
  }
}
