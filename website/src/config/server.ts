import 'server-only';

const origin = process.env.BACKEND_API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();
if (!origin || !/^https?:$/.test(new URL(origin).protocol)) {
  throw new Error('Configure BACKEND_API_URL or NEXT_PUBLIC_API_URL with an HTTP(S) origin');
}
export const backendApiUrl = origin.replace(/\/+$/, '');
const catalogOrigin = process.env.CATALOG_API_URL?.trim() || backendApiUrl;
if (!/^https?:$/.test(new URL(catalogOrigin).protocol)) {
  throw new Error('Configure CATALOG_API_URL with an HTTP(S) origin');
}
export const catalogApiUrl = catalogOrigin.replace(/\/+$/, '');
const configuredOrganization = process.env.CATALOG_ORGANIZATION_SLUG?.trim()
  || process.env.NEXT_PUBLIC_ORGANIZATION_SLUG?.trim();
if (!configuredOrganization) {
  throw new Error('Configure CATALOG_ORGANIZATION_SLUG with the website organization slug');
}
export const organizationSlug = configuredOrganization;
export const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME
  || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
