'use client';

import { IconHeadset, IconShieldCheck, IconWorld } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import styles from './home-after-hero-intro.module.css';

const assurances = [
  { Icon: IconShieldCheck, titleKey: 'home.exportProcess.secure_transparent', suffixKey: 'home.exportProcess.process' },
  { Icon: IconHeadset, titleKey: 'home.exportProcess.dedicated_export', suffixKey: 'home.exportProcess.support' },
  { Icon: IconWorld, titleKey: 'home.exportProcess.global', suffixKey: 'home.exportProcess.network' },
] as const;

export function HomeAfterHeroIntro() {
  const { t } = useLanguage();

  return (
    <section className={styles.section} aria-labelledby="home-intro-heading">
      <div className={`site-container-wide ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={`shiva-eyebrow ${styles.eyebrow}`}>{t('home.welcome.trusted_eyebrow')}</p>
          <h2 id="home-intro-heading">{t('home.welcome.export_partner_title')}</h2>
          <p className={`description-copy ${styles.description}`}>{t('home.whyUs.from_trusted_global_sourcing_to_qua')}</p>
        </div>
        <div className={styles.scene}>
          <div className={styles.globe} aria-hidden="true" />
          <svg className={styles.orbit} viewBox="0 0 840 540" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="export-orbit-gold" gradientUnits="userSpaceOnUse" x1="0" y1="408" x2="836" y2="175">
                <stop stopColor="var(--shiva-gold-deep)" />
                <stop offset=".48" stopColor="var(--shiva-gold)" />
                <stop offset="1" stopColor="var(--shiva-gold-deep)" />
              </linearGradient>
              <mask id="export-orbit-behind-globe" maskUnits="userSpaceOnUse" x="0" y="0" width="840" height="540">
                <rect width="840" height="540" fill="white" />
                <circle cx="398" cy="270" r="265" fill="black" />
              </mask>
            </defs>
            <g stroke="url(#export-orbit-gold)" strokeWidth="2.6">
              <path d="M3 376 C-3 337 110 271 311 209 C534 141 823 112 836 170"
                mask="url(#export-orbit-behind-globe)" />
              <path d="M836 170 C842 192 810 222 758 248 C619 320 335 409 111 408 C43 408 7 396 3 376" />
            </g>
            <g fill="var(--shiva-gold)">
              <circle cx="111" cy="408" r="8" /><circle cx="758" cy="248" r="8" />
            </g>
          </svg>
          <ul className={styles.assurances}>
            {assurances.map(({ Icon, titleKey, suffixKey }, index) => (
              <li key={titleKey}>
                <Icon className={styles.icon} stroke={1.65} aria-hidden="true" />
                <div className={styles.label}>
                  <span className={styles.number} aria-hidden="true">0{index + 1}</span>
                  <span>{t(titleKey)} {t(suffixKey)}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

