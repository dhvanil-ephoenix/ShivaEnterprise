'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  IconSearch,
  IconShoppingCart,
  IconClipboardList,
  IconMessageDots,
  IconArrowUpRight,
  IconShieldCheck,
  IconHeadset,
  IconWorld,
  IconCheck,
} from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';

/* ---- shared colors and motion -------------------------------------
   cream : var(--shiva-white)     black : var(--shiva-black)     white : var(--shiva-white)
------------------------------------------------------------------- */
const EASE = [0.16, 1, 0.3, 1] as const;

/* Light CTA pill for the dark process section */
const BTN_DARK =
  'group inline-flex h-12 cursor-pointer items-center justify-center gap-3 rounded-full bg-[var(--shiva-gold)] pl-6 pr-2 text-sm font-semibold text-black no-underline transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-gold)]';

export function ExportProcess() {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const [isCompact, setIsCompact] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setIsCompact(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const steps = [
    {
      no: '01',
      icon: IconSearch,
      title: t('home.exportProcess.explore_products'),
      desc: t('home.exportProcess.browse_by_category_brand_or_search_'),
    },
    {
      no: '02',
      icon: IconShoppingCart,
      title: t('home.exportProcess.add_to_inquiry'),
      desc: t('home.exportProcess.select_multiple_products_and_add_to'),
    },
    {
      no: '03',
      icon: IconClipboardList,
      title: t('home.exportProcess.submit_requirements'),
      desc: t('home.exportProcess.share_your_business_details_country'),
    },
    {
      no: '04',
      icon: IconMessageDots,
      title: t('home.exportProcess.receive_quotation'),
      desc: t('home.exportProcess.our_team_will_get_back_to_you_with_'),
    },
  ];
  const total = steps.length;

  const trust = [
    { icon: IconShieldCheck, text: `${t('home.exportProcess.secure_transparent')} ${t('home.exportProcess.process')}` },
    { icon: IconHeadset, text: `${t('home.exportProcess.dedicated_export')} ${t('home.exportProcess.support')}` },
    { icon: IconWorld, text: `${t('home.exportProcess.global')} ${t('home.exportProcess.network')}` },
  ];

  const fadeUp = (delay = 0) => ({
    initial: reduce ? (false as const) : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.7, ease: EASE, delay },
  });
  // Keep the phone layout static and explicitly visible after the breakpoint switches.
  // The component first hydrates with the desktop media state, so removing only
  // whileInView can leave Framer Motion's initial opacity at zero on phones.
  const reveal = (delay = 0) => isCompact
    ? { initial: false as const, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
    : fadeUp(delay);

  return (
    <section
      id="process"
      className="relative w-full shrink-0 bg-white"
    >
      <div
        className="relative flex w-full flex-col justify-center bg-white py-7 sm:py-12 lg:py-16"
      >
        <div className={`${isCompact ? 'site-container' : 'site-container-wide'} flex flex-col`}>
          <motion.div {...reveal()} className="mb-5 flex flex-col justify-between gap-3 border-b border-black/15 pb-5 sm:mb-10 sm:flex-row sm:items-end sm:gap-5 sm:pb-6 lg:mb-8 lg:pb-7">
            <div className="max-w-3xl">
              <p className="mb-3 shiva-eyebrow text-black/70">
                {t('home.exportProcess.simpler_way')}
              </p>
              <h2 className="max-w-[16ch] text-[clamp(1.8rem,8vw,2.4rem)] font-extrabold leading-[1.02] tracking-[-0.045em] text-black sm:text-5xl lg:max-w-none lg:text-6xl">
                {t('home.exportProcess.how_export')} {t('home.exportProcess.inquiries')} {t('home.exportProcess.work')}
              </h2>
            </div>
            <p className="max-w-md type-lead text-black/65 sm:pb-1">
              {t('home.exportProcess.from_exploring_the_right_machinery_')}
            </p>
          </motion.div>

          <motion.div {...reveal(0.08)}>
            {!isCompact && <div className="mb-3 flex items-center gap-4 sm:mb-4" aria-hidden="true">
              <span className="shrink-0 text-[11px] font-extrabold tabular-nums tracking-[0.16em] text-black/55">
                {t('home.exportProcess.step_counter', { num: `0${active + 1}` })}
              </span>
              <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-black/10">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-[var(--shiva-gold)]"
                  animate={{ width: `${((active + 1) / total) * 100}%` }}
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 24 }}
                />
              </div>
            </div>}
            <div
              role={isCompact ? 'list' : 'tablist'}
              aria-orientation={isCompact ? undefined : 'horizontal'}
              aria-label={t('home.exportProcess.step_aria')}
              onKeyDown={!isCompact ? (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setActive((current) => Math.min(total - 1, current + 1)); }
                if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setActive((current) => Math.max(0, current - 1)); }
                if (e.key === 'Home') { e.preventDefault(); setActive(0); }
                if (e.key === 'End') { e.preventDefault(); setActive(total - 1); }
              } : undefined}
              className={isCompact
                ? 'relative overflow-hidden rounded-[24px] bg-[var(--shiva-ink)] px-4 py-1 text-white'
                : 'grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4'}
            >
              {isCompact && <span aria-hidden="true" className="absolute bottom-9 left-[2.375rem] top-9 w-px bg-white/15" />}
              {steps.map((s, i) => {
                const Icon = s.icon;
                const isActive = i === active;
                const done = i < active;
                if (isCompact) {
                  return (
                    <article
                      key={s.no}
                      role="listitem"
                      className={`relative z-10 flex items-start gap-3.5 py-4 ${i < total - 1 ? 'border-b border-white/10' : ''}`}
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--shiva-gold)] text-[var(--shiva-ink)]">
                        <Icon size={20} stroke={1.9} />
                      </span>
                      <span className="min-w-0 pt-0.5">
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#e2c36f]">
                          {t('home.exportProcess.step_label', { num: s.no })}
                        </span>
                        <span className="block text-[15px] font-extrabold leading-tight tracking-tight text-white">{s.title}</span>
                        <span className="mt-1 block text-[12px] leading-[1.55] text-white/70">{s.desc}</span>
                      </span>
                    </article>
                  );
                }
                return (
                  <motion.button
                    key={s.no}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => setActive(i)}
                    initial={reduce ? false : { opacity: 0.65, y: 20, scale: 0.98 }}
                    animate={{
                      opacity: isActive ? 1 : 0.88,
                      y: isActive ? -7 : 0,
                      scale: isActive ? 1.025 : 1,
                    }}
                    whileHover={{ opacity: 1 }}
                    whileFocus={{ opacity: 1 }}
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 230, damping: 22, delay: i * 0.07 }}
                    className={`group relative flex min-h-[86px] cursor-pointer items-center gap-3 overflow-hidden rounded-[var(--radius-panel)] border p-3 text-left outline-none transition-all duration-300 focus-visible:border-[var(--shiva-gold)] focus-visible:bg-[#f1e4c5] focus-visible:ring-2 focus-visible:ring-[var(--shiva-gold)] focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:min-h-[210px] sm:flex-col sm:items-start sm:gap-0 sm:p-6 xl:min-h-[250px] xl:px-6 xl:py-7 ${isActive ? 'border-[var(--shiva-gold)] bg-[#f1e4c5] text-black shadow-[0_16px_38px_rgba(97,72,23,0.12)]' : 'border-[#e7e1d6] bg-[#faf9f6] text-black hover:-translate-y-1 hover:border-[var(--shiva-gold)] hover:bg-[#f1e4c5] hover:shadow-[0_12px_28px_rgba(29,32,25,0.08)] xl:bg-transparent xl:shadow-none'
                      }`}
                  >
                    <span className="flex w-10 shrink-0 flex-col items-center gap-1 sm:mb-7 sm:w-full sm:flex-row sm:justify-between sm:gap-0 lg:mb-8 xl:relative xl:justify-center">
                      <span className={`grid size-9 place-items-center rounded-full transition-colors duration-300 group-hover:bg-[var(--shiva-ink)] group-hover:text-[#e4c16a] group-focus-visible:bg-[var(--shiva-ink)] group-focus-visible:text-[#e4c16a] sm:size-11 ${isActive ? 'bg-[var(--shiva-ink)] text-[#e4c16a]' : 'bg-[#e5c36f] text-[var(--shiva-ink)]'}`}>
                        {done ? <IconCheck size={19} stroke={2.5} /> : <Icon size={19} stroke={1.8} />}
                      </span>
                      <span className={`text-sm font-bold tabular-nums tracking-wide xl:absolute xl:right-0 ${isActive ? 'text-black/55' : 'text-black/40'}`}>{s.no}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col sm:mt-auto">
                      <span className="text-base font-extrabold leading-tight tracking-tight text-black sm:text-xl lg:text-[1.35rem]">{s.title}</span>
                      <span className="mt-1 line-clamp-2 type-compact-description font-medium text-black/65 sm:mt-2">{s.desc}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>

          <div className="mt-5 flex flex-col gap-4 border-t border-black/15 pt-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pt-5">
            <motion.div className={isCompact ? 'flex justify-center' : undefined} whileHover={isCompact ? undefined : { y: -2 }} whileTap={isCompact ? undefined : { scale: 0.97 }}>
              <Link href="/contact#contact-form" className={`${BTN_DARK} ${isCompact ? 'min-w-[210px] self-center justify-center px-4 pr-2' : ''}`}>
                <span>{t('home.exportProcess.start_your_inquiry')}</span>
                <span className="grid size-8 place-items-center rounded-full bg-[var(--shiva-white)] text-black"><IconArrowUpRight size={18} /></span>
              </Link>
            </motion.div>
            <ul className={`flex list-none flex-wrap gap-x-6 gap-y-3 p-0 ${isCompact ? 'flex-col' : ''}`}>
              {trust.map((tr) => {
                const TIcon = tr.icon;
                return (
                  <li key={tr.text} className="flex items-center gap-2 text-xs font-bold text-black/80 sm:text-sm">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-black/10 bg-[var(--shiva-gold)] text-black"><TIcon size={16} stroke={1.9} /></span>
                    {tr.text}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
