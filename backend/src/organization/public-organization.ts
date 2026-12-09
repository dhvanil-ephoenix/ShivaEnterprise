import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';

export function resolvePublicOrganizationSlug(requestedSlug?: string | null): string {
  if (requestedSlug != null && typeof requestedSlug !== 'string') {
    throw new BadRequestException('Invalid organization slug');
  }

  const slug = requestedSlug?.trim() || process.env.CATALOG_ORGANIZATION_SLUG?.trim();
  if (!slug) {
    throw new ServiceUnavailableException('Default public organization is not configured');
  }
  return slug;
}
