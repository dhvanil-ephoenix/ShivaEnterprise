'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { IconArrowUpRight, IconMessageCircle } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';

/* ---- design tokens (same as Hero / Navbar / Categories) ------------
   background : photo + one flat black tint (no gradient)
   text       : white, solid yellow var(--shiva-white) for the accent (no gradient text)
   buttons    : full pill + icon circle (same as Hero)
------------------------------------------------------------------- */
const EASE = [0.16, 1, 0.3, 1] as const;

/* Yellow pill + black circle (Categories "View All items" look, made for dark backgrounds) */
const BTN_YELLOW =
  'group inline-flex h-12 w-fit max-w-full cursor-pointer items-center justify-center gap-3 whitespace-nowrap rounded-full bg-[var(--shiva-white)] pl-6 pr-2 text-sm font-bold text-black no-underline transition-colors duration-200 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-white)] max-sm:h-11 max-sm:gap-2 max-sm:pl-4 max-sm:text-[13px]';

/* Hero secondary button (circle + text), colours flipped for dark backgrounds */
const BTN_PLAY =
  'group inline-flex h-12 w-fit cursor-pointer items-center gap-3 rounded-full border-0 bg-transparent pr-2 text-sm font-semibold text-white no-underline transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-white)] max-sm:h-11 max-sm:gap-2 max-sm:text-[13px]';

const stack: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};

export function SpecificMachineryBanner() {
  const { t } = useLanguage();
  const reduce = !!useReducedMotion();

  return (
    <section id="specific-machinery" className="relative w-full overflow-hidden bg-[var(--shiva-ivory)]">
      {/* clean photo background */}
      <Image
        src="/images/export/global-shipping-port-hd.webp"
        alt=""
        fill
        sizes="100vw"
        quality={95}
        className="object-cover object-center"
        aria-hidden="true"
      />
      {/* one flat tint so the text stays readable (delete this line for the raw photo) */}
      <div className="pointer-events-none absolute inset-0 bg-black/60" />

      <div className="site-container relative z-10 section-space-normal">
        <motion.div
          variants={stack}
          initial={reduce ? 'show' : 'hidden'}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="max-w-[640px]"
        >
          {/* Shared eyebrow styling on the dark banner. */}
          <motion.span
            variants={rise}
            className="shiva-eyebrow text-white/80"
          >
            {t('home.specific.custom_sourcing')}
          </motion.span>

          <motion.h2
            variants={rise}
            className="mt-4 leading-[1.1] tracking-tight text-white"
          >
            {t('home.specific.titlePart1')}{' '}
            <span className="title-accent-on-dark">{t('home.specific.titleAccent')}</span>
          </motion.h2>

          {/* yellow left line = same accent as the Hero stats */}
          <motion.p
            variants={rise}
            className="mt-5 max-w-[52ch] border-l-2 border-[var(--shiva-white)] pl-4 type-lead text-white/85"
          >
            {t('home.specific.send_us_your_requirements_and_get_a')}
          </motion.p>

          {/* buttons */}
          <motion.div
            variants={rise}
            className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 max-sm:flex-col max-sm:items-start"
          >
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link href="/contact#contact-form" className={BTN_YELLOW}>
                <span>{t('home.specific.request_a_custom_quote')}</span>
                <span className="grid size-8 place-items-center rounded-full bg-black text-[var(--shiva-white)]">
                  <IconArrowUpRight size={18} />
                </span>
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link href="/contact#contact-form" className={BTN_PLAY}>
                <span className="grid size-10 place-items-center rounded-full bg-[var(--shiva-white)] text-black transition-transform duration-200 group-hover:scale-110 max-sm:size-9">
                  <IconMessageCircle size={18} stroke={2} />
                </span>
                <span>{t('home.specific.contact_our_team')}</span>
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
