export const CLOUDINARY_HOST = 'res.cloudinary.com';

export const IMAGE_HOSTS = [
  CLOUDINARY_HOST,
  'images.unsplash.com',
  'cdn.21st.dev',
] as const;

export const IMAGE_REMOTE_PATTERNS = IMAGE_HOSTS.map((hostname) => ({
  protocol: 'https' as const,
  hostname,
}));

/** Shared policy for optimized images and the server-side image proxy. */
export function isAllowedImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && !url.username && !url.password
      && (!url.port || url.port === '443')
      && IMAGE_HOSTS.some((hostname) => hostname === url.hostname);
  } catch {
    return false;
  }
}
