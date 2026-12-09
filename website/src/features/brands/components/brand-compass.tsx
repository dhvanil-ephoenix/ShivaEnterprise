import Link from 'next/link';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import type { BrandItem } from '@/config/brands';
import { useLanguage } from '@/context/language-context';
import { brandPath } from '@/lib/catalog-navigation';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import styles from './brand-pages.module.css';

const OrbitLink = motion.create(Link);

export function BrandCompass({ brands }: { brands: readonly BrandItem[] }) {
  const { t } = useLanguage();
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'end start'] });
  const turn = useTransform(scrollYProgress, [0, 1], [-42, 42]);
  const upright = useTransform(turn, angle => -angle);
  const featured = brands.slice(0, 6);
  return (
    <aside ref={stage} className={styles.compass} aria-label={t('brandPage.partner_count')}>
      <div className={styles.instrument}>
        <div className={styles.hub}>
          <strong>{String(brands.length).padStart(2, '0')}</strong>
          <span>{t('brandPage.partner_count')}</span>
        </div>
        <motion.div className={styles.orbit} style={{ rotate: reduced ? 0 : turn }}>
          {featured.map((brand, index) => {
            const angle = 2 * Math.PI * index / featured.length - Math.PI / 2;
            return (
              <OrbitLink key={brand.id} href={brandPath(brand.slug)} aria-label={brand.name}
                className={styles.satellite}
                style={{ rotate: reduced ? 0 : upright, left: `${(50 + 50 * Math.cos(angle)).toFixed(3)}%`, top: `${(50 + 50 * Math.sin(angle)).toFixed(3)}%` }}>
                {brand.logo ? <SafeImage src={brand.logo} alt={brand.name} fill sizes="70px"
                  className="object-contain" fallbackVariant="brand" /> : brand.name.slice(0, 3)}
              </OrbitLink>
            );
          })}
        </motion.div>
      </div>
      <p className={`description-copy ${styles.compassCaption}`}>{t('home.brands.we_supply_machinery_from_leading_br')}</p>
    </aside>
  );
}
