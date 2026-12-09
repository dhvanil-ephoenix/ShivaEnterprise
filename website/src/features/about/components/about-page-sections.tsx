'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  IconArrowRight,
  IconCertificate,
  IconEye,
  IconPhoneCall,
  IconShieldCheck,
  IconTarget,
  IconTools,
  IconTruckDelivery,
} from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { ABOUT_STATS, ABOUT_STRENGTHS } from '@/config/about';
import { NumberTicker } from '@/shared/components/common/number-ticker';
import { AppButton } from '@/shared/components/common/app-button';
import styles from './about-story.module.css';

const CONTAINER = 'site-container';
const SECTION = 'relative w-full overflow-hidden section-space-normal';
const H2 = 'leading-[1.1] tracking-tight';
const BTN_PLAY_LIGHT =
  'group inline-flex h-12 cursor-pointer items-center gap-3 border-0 bg-transparent pr-2 text-sm font-semibold text-white no-underline transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-gold)]';

const STRENGTH_ICONS = {
  certificate: <IconCertificate size={26} stroke={1.8} />,
  'shield-check': <IconShieldCheck size={26} stroke={1.8} />,
  tools: <IconTools size={26} stroke={1.8} />,
  'truck-delivery': <IconTruckDelivery size={26} stroke={1.8} />,
} as const;

function Eyebrow({ text, tone = 'light' }: { text: string; tone?: 'light' | 'dark'; }) {
  return <span className={`shiva-eyebrow ${tone === 'dark' ? 'text-white/70' : 'text-black/70'}`}>{text}</span>;
}

export function AboutPurposeSection() {
  const { t } = useLanguage();

  return (
    <section id="about-company" className={`${SECTION} scroll-mt-[100px] bg-white`} suppressHydrationWarning>
      <div className={CONTAINER}>
        <div className="mb-10 grid grid-cols-1 gap-6 lg:mb-14 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
          <div>
            <div data-story="copy"><Eyebrow text={t('about.our_purpose')} /></div>
            <h2 data-story="heading" className={`${H2} mt-4 flex flex-col text-black`}>
              <span>{t('about.partnerTitlePart1')}</span>
              <span className="title-accent">{t('about.partnerTitleAccent')}</span>
            </h2>
          </div>
          <p data-story="copy" className="max-w-[52ch] border-l-2 border-[var(--shiva-gold)] pl-4 type-description text-black/75">
            {t('about.check_out_the_extensive_range_of_ma')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div data-story="panel" className="site-card-padding flex flex-col rounded-3xl bg-[var(--shiva-ink)]">
            <span className="grid size-14 place-items-center rounded-full bg-[var(--shiva-gold)] text-[var(--shiva-ink)]"><IconEye size={26} stroke={2} /></span>
            <h3 className="mt-6 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{t('about.our_vision')}</h3>
            <p className="mt-3 max-w-[52ch] type-compact-description text-white/75">{t('about.our_vision_is_to_be_a_world-renowne')}</p>
          </div>
          <div data-story="panel" className="site-card-padding flex flex-col rounded-3xl bg-[var(--shiva-ivory)]">
            <span className="grid size-14 place-items-center rounded-full bg-[var(--shiva-ink)] text-[var(--shiva-gold)]"><IconTarget size={26} stroke={2} /></span>
            <h3 className="mt-6 text-2xl font-extrabold tracking-tight text-black sm:text-3xl">{t('about.our_mission')}</h3>
            <p className="mt-3 max-w-[52ch] type-compact-description text-black/80">{t('about.our_mission_is_to_enable_our_custom')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AboutMilestonesSection() {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <section className="relative w-full overflow-hidden bg-[var(--shiva-ink)] section-space-compact">
      <div className={CONTAINER}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-10">
          {ABOUT_STATS.map((stat) => (
            <div key={stat.labelKey} data-story="stat" className="relative flex flex-col items-start pl-4">
              <span className="text-[length:var(--type-stat-value-display-size)] font-extrabold leading-none tracking-tight text-[var(--shiva-gold)]">{mounted && !reduce ? <NumberTicker value={stat.value} duration={1400} /> : stat.value}</span>
              <span className="mt-3 max-w-[18ch] text-[length:var(--type-stat-label-display-size)] font-semibold leading-tight text-white">{t(stat.labelKey)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSolutionsSection() {
  const { t } = useLanguage();

  return (
    <section className={`${SECTION} bg-white`} aria-labelledby="solutions-title" suppressHydrationWarning>
      <div className={CONTAINER}>
        <div id="solutions" className="mb-10 grid scroll-mt-[100px] grid-cols-1 gap-6 lg:mb-14 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
          <div>
            <div data-story="copy"><Eyebrow text={t('about.core_services')} /></div>
            <h2 id="solutions-title" data-story="heading" className={`${H2} mt-4 flex flex-col text-black`}>
              <span>{t('about.solutionsTitlePart1')}</span>
              <span className="title-accent">{t('about.solutionsTitleAccent')}</span>
            </h2>
          </div>
          <p data-story="copy" className="max-w-[52ch] border-l-2 border-[var(--shiva-gold)] pl-4 type-description text-black/75">{t('about.from_purchase_and_financing_to_on-s')}</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ABOUT_STRENGTHS.map((item, index) => (
            <div key={item.anchorId} id={item.anchorId} tabIndex={-1} role="group"
              aria-labelledby={`${item.anchorId}-title`} data-desktop-scroll-target="solutions"
              className={styles.serviceAnchor} data-story="service">
              <Link href="/contact#contact-form" className="site-card-padding group flex h-full flex-col justify-between rounded-3xl bg-[var(--shiva-ivory)] no-underline outline-none transition-all duration-300 hover:-translate-y-1 hover:bg-[var(--shiva-ink)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-gold)]">
                <span className={styles.index} aria-hidden="true">{String(index + 1).padStart(2, '0')} / {String(ABOUT_STRENGTHS.length).padStart(2, '0')}</span>
                <div>
                  <span className="grid size-14 place-items-center rounded-full bg-[var(--shiva-ink)] text-[var(--shiva-gold)] transition-colors duration-300 group-hover:bg-[var(--shiva-gold)] group-hover:text-[var(--shiva-ink)]">{STRENGTH_ICONS[item.iconName]}</span>
                  <h3 id={`${item.anchorId}-title`} className="mt-6 [--type-subheading-size:18px] [--type-subheading-weight:600] leading-snug tracking-tight text-black transition-colors duration-300 group-hover:text-white">{t(item.titleKey)}</h3>
                  <p className="mt-2 type-compact-description text-black/70 transition-colors duration-300 group-hover:text-white/70">{t(item.descKey)}</p>
                </div>
                <div className="mt-8 flex items-center justify-between border-t border-black/15 pt-4 transition-colors duration-300 group-hover:border-white/15">
                  <span className="text-sm font-bold text-black transition-colors duration-300 group-hover:text-white">{t('about.learn_more')}</span>
                  <span className="grid size-11 place-items-center rounded-full bg-[var(--shiva-ink)] text-[var(--shiva-gold)] transition-colors duration-300 group-hover:bg-[var(--shiva-gold)] group-hover:text-[var(--shiva-ink)]"><IconArrowRight size={20} stroke={2} className="transition-transform duration-200 group-hover:translate-x-0.5" /></span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutCallToActionSection() {
  const { t } = useLanguage();

  return (
    <section className={`${SECTION} bg-[var(--shiva-ink)] text-center text-white`} suppressHydrationWarning>
      <div className="site-container-compact mx-auto flex flex-col items-center">
        <div data-story="copy"><Eyebrow text={t('about.ready_to_upgrade')} tone="dark" /></div>
        <h2 data-story="heading" className={`${H2} mt-4 text-white`}>{t('about.ready_to_upgrade_title')}</h2>
        <p data-story="copy" className="mt-6 max-w-[52ch] type-description text-white/75">{t('about.speak_directly_with_our_machinery_s')}</p>
        <div data-story="copy" className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <div><AppButton href="/contact#contact-form" variant="yellow" size="lg" label={t('about.contact_our_experts')} /></div>
          <div>
            <a href={`tel:${siteConfig.contact.primaryPhoneRaw}`} className={BTN_PLAY_LIGHT}>
              <span className="grid size-10 place-items-center rounded-full bg-[var(--shiva-gold)] text-[var(--shiva-ink)] transition-transform duration-200 group-hover:scale-110"><IconPhoneCall size={18} /></span>
              <span>{t('about.call_us_now')}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
