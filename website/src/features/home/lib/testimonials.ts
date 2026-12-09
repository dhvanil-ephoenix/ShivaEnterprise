import 'server-only';
import { unstable_cache } from 'next/cache';
import { backendApiUrl, organizationSlug } from '@/config/server';

export type Testimonial = { id: string; name: string; location: string; description: string; rating: number; imageUrl?: string | null };

export const TESTIMONIALS_CACHE_TAG = 'public-testimonials';

async function loadTestimonials(): Promise<Testimonial[]> {
  const params = new URLSearchParams({ org: organizationSlug });
  const response = await fetch(`${backendApiUrl}/api/testimonials?${params}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Could not load testimonials');
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid testimonials response');
  return data;
}

const getCachedTestimonials = unstable_cache(
  loadTestimonials,
  [TESTIMONIALS_CACHE_TAG, backendApiUrl, organizationSlug],
  { tags: [TESTIMONIALS_CACHE_TAG], revalidate: 30 },
);

export function getTestimonials(): Promise<Testimonial[]> {
  return getCachedTestimonials();
}
