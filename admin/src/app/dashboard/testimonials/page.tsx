import PageContainer from '@/components/layout/page-container';
import TestimonialsManager from '@/features/testimonials/testimonials-manager';

export default function TestimonialsPage() {
  return <PageContainer pageTitle="Testimonials" pageDescription="Manage customer reviews shown on the website."><TestimonialsManager /></PageContainer>;
}

