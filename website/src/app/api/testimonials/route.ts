import { getTestimonials } from '@/features/home/lib/testimonials';

const headers = { 'Cache-Control': 'no-store' };

export async function GET() {
  try {
    return Response.json(await getTestimonials(), { headers });
  } catch {
    return Response.json({ error: 'Testimonials unavailable' }, { status: 503, headers });
  }
}
