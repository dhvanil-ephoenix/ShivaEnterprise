import { queryOptions } from '@tanstack/react-query';
import { listTestimonials } from './service';

export const testimonialsQueryOptions = queryOptions({
  queryKey: ['testimonials'],
  queryFn: ({ signal }) => listTestimonials(signal),
  staleTime: 60 * 1000
});
