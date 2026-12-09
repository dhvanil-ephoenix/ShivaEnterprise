import { getRequestOrigin } from '@/lib/server/request-origin';
import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata } from '@/config/seo';
import { HeroSection } from '@/features/home/components/hero-section';
import { HomeAfterHeroIntro } from '@/features/home/components/home-after-hero-intro';
import { TemplateHomePage } from '@/features/home/components/template-home-page';
import { getTestimonials } from '@/features/home/lib/testimonials';
import styles from '@/features/home/components/home-theme.module.css';

export async function generateMetadata() {
  return buildPageMetadata(pageMetadata['/'], await getRequestOrigin());
}

export default async function HomePage() {
  const testimonials = await getTestimonials().catch(() => []);
  return (
    <>
      <div id="opening" className={`${styles.page} ${styles.layout}`}>
        <HeroSection />
        <HomeAfterHeroIntro />
      </div>
      <TemplateHomePage testimonials={testimonials} />
    </>
  );
}
