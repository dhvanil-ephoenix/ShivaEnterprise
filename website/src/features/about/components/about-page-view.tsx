'use client';

import { useRef } from 'react';
import Image from 'next/image';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { useLanguage } from '@/context/language-context';
import { ABOUT_HIGHLIGHTS } from '@/config/about';
import { LuminaInteractiveList } from '@/features/about/components/lumina-interactive-list';
import { AboutCallToActionSection, AboutMilestonesSection, AboutPurposeSection, AboutSolutionsSection } from './about-page-sections';
import {
  IconCircleCheck,
} from '@tabler/icons-react';

/* ---- design tokens (aligned with the Contact and Product pages) ----
   paper : var(--shiva-paper)     forest : var(--shiva-ink)     gold : var(--shiva-gold)
   buttons  : full pill + icon circle on the right
------------------------------------------------------------------- */
import { AboutStory } from './about-story';

const CONTAINER = 'site-container';
const SECTION_COMPACT = 'relative w-full overflow-hidden section-space-compact';
const H2 =
  'leading-[1.1] tracking-tight';

/* Shared project eyebrow treatment. */
function Eyebrow({ text, tone = 'light' }: { text: string; tone?: 'light' | 'dark'; }) {
  const color = tone === 'dark' ? 'text-white/70' : 'text-black/70';
  return (
    <span className={`shiva-eyebrow ${color}`}>
      {text}
    </span>
  );
}

export default function AboutPage() {
  const { t } = useLanguage();
  const reduce = !!useReducedMotion();

  /* scroll-linked parallax for the facility photo */
  const imageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: imageRef,
    offset: ['start end', 'end start'],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);
  const imgScale = useTransform(scrollYProgress, [0, 0.5], [1.12, 1]);

  return (
    <div className="about-page-wrapper scroll-mt-[100px]">
      {/* =========================================================
          1. TOP HERO: LUMINA INTERACTIVE WEBGL MACHINERY SHOWCASE
          ========================================================= */}
      <LuminaInteractiveList />

      <AboutStory>
        <AboutPurposeSection />
        <AboutMilestonesSection />

        {/* =========================================================
            4. TWO DECADES OF TRUST  (yellow, compact list + parallax photo)
            ========================================================= */}
        <section className={`${SECTION_COMPACT} bg-[var(--shiva-ivory)]`} suppressHydrationWarning>
          <div className={CONTAINER}>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
              {/* ---- left: text + compact list ---- */}
              <div

                className="flex flex-col"
              >
                <div data-story="copy">
                  <Eyebrow text={t('about.authorized_dealer_exporter')} />
                </div>

                <h2 data-story="heading" className={`${H2} mt-4 flex flex-col text-black`}>
                  <span>{t('about.facilityTitlePart1')}</span>
                  <span className="title-accent">{t('about.facilityTitleAccent')}</span>
                </h2>

                <p
                  data-story="copy"
                  className="mt-5 max-w-[52ch] border-l-2 border-black pl-4 type-description text-black/80"
                >
                  {t('about.since_2004_shiva_enterprise_has_sto')}
                </p>

                <div className="mt-6 flex flex-col">
                  {ABOUT_HIGHLIGHTS.map((item) => (
                    <div
                      key={item.titleKey}
                      data-story="check"
                      className="group relative flex items-start gap-4 py-4 sm:items-center"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--shiva-ink)] text-[var(--shiva-gold)] transition-transform duration-300 group-hover:scale-110">
                        <IconCircleCheck size={20} stroke={2.4} />
                      </span>
                      <div className="min-w-0 transition-transform duration-300 group-hover:translate-x-1">
                        <h4 className="text-base font-extrabold leading-snug tracking-tight text-black">
                          {t(item.titleKey)}
                        </h4>
                        <p className="mt-0.5 line-clamp-2 type-compact-description text-black/70">
                          {t(item.descKey)}
                        </p>
                      </div>

                      {/* divider line that draws in */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-px origin-left bg-black/30"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* ---- right: photo (opens on scroll, then parallax) ---- */}
              <div
                ref={imageRef}

                className="relative h-[320px] w-full sm:h-[400px] lg:h-[520px]"
              >
                <div
                  data-story="photo"
                  className="absolute inset-0 overflow-hidden rounded-3xl bg-[#f1f1f1]"
                >
                  <motion.div
                    style={reduce ? undefined : { y: imgY, scale: imgScale }}
                    className="absolute left-0 top-[-10%] h-[120%] w-full will-change-transform"
                  >
                    <Image
                      src="/images/farm-tractor-banner-hd.webp"
                      quality={95}
                      alt={t('about.field_tractor_alt')}
                      fill
                      sizes="(min-width: 1024px) 930px, (min-width: 640px) max(100vw, 45rem), max(100vw, 36rem)"
                      className="machinery-photo object-cover object-[80%_center]"
                    />
                  </motion.div>
                </div>

              </div>
            </div>
          </div>
        </section>

        <AboutSolutionsSection />
        <AboutCallToActionSection />
      </AboutStory>
    </div>
  );
}
