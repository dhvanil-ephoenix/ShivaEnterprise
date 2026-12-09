'use client';

import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { HERO_STATS } from '@/config/hero';
import { useEffect, useState } from 'react';
import { NumberTicker } from '@/shared/components/common/number-ticker';
import {
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandWhatsapp,
  IconBrandX,
} from '@tabler/icons-react';
import styles from './hero-proof-bar.module.css';

const SOCIALS = [
  { label: 'Instagram', href: siteConfig.social.instagram, Icon: IconBrandInstagram },
  { label: 'Facebook', href: siteConfig.social.facebook, Icon: IconBrandFacebook },
  { label: 'X', href: siteConfig.social.twitter, Icon: IconBrandX },
];

export function HeroProofBar() {
  const { t } = useLanguage();
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 599px) and (prefers-reduced-motion: no-preference)');
    let ready = !document.querySelector('[data-site-loader]') ||
      performance.getEntriesByName('shiva:loader-finished', 'mark').length > 0;
    const sync = () => setAnimate(ready && mobile.matches);
    const onReady = () => { ready = true; sync(); };
    sync();
    mobile.addEventListener('change', sync);
    window.addEventListener('shiva:loader-finished', onReady);
    return () => {
      mobile.removeEventListener('change', sync);
      window.removeEventListener('shiva:loader-finished', onReady);
    };
  }, []);

  return (
    <div className={styles.proof} data-nav-surface>
      <div className={`site-container-wide ${styles.proofInner}`}>
        <div className={styles.proofIntro}>
          <p>{t('home.hero.trusted_worldwide')}</p>
          <div className={styles.socials}>
            {SOCIALS.map(({ label, href, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <Icon size={17} stroke={1.7} aria-hidden="true" />
              </a>
            ))}
            <a
              className={styles.whatsapp}
              href={siteConfig.contact.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('legal.chat_whatsapp')}
            >
              <IconBrandWhatsapp size={19} stroke={1.7} aria-hidden="true" />
            </a>
          </div>
        </div>
        <dl className={styles.stats}>
          {HERO_STATS.map((stat) => (
            <div key={stat.labelKey}>
              <dt>
                <span className="sr-only">{t(stat.labelKey)}</span>
                <span aria-hidden="true" className={styles.fullLabel}>{t(stat.labelKey)}</span>
                <span aria-hidden="true" className={styles.shortLabel}>{t(stat.shortLabelKey)}</span>
              </dt>
              <dd>{animate ? <><span className="sr-only">{stat.value}</span><span aria-hidden="true"><NumberTicker value={stat.value} startAt={1} /></span></> : stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
