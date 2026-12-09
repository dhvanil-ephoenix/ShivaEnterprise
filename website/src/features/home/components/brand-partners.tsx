'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useInView } from 'framer-motion';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import { getBrandItems, type BrandItem } from '@/config/brands';
import { brandPath } from '@/lib/catalog-navigation';
import styles from './brand-partners.module.css';

export function BrandPartners() {
  const { brands } = useCatalog();
  const withLogos = getBrandItems(brands).filter(brand => brand.logo);
  return withLogos.length ? <BrandStrip brands={withLogos} /> : null;
}

function BrandStrip({ brands }: { brands: BrandItem[] }) {
  const { t } = useLanguage();
  const section = useRef<HTMLElement>(null);
  const nearby = useInView(section, { margin: '120px 0px' });
  const [pageVisible, setPageVisible] = useState(false);

  useEffect(() => {
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // One full cycle must fill the strip even when only a few brands have logos.
  const repetitions = Math.ceil(6 / brands.length);
  const cycle = Array.from({ length: repetitions }, () => brands).flat();

  return (
    <section id="brands" ref={section} aria-label={t('home.brands.aria_label')} className={styles.section}>
      <div className={`site-container-wide ${styles.viewport}`}>
        <div className={styles.track} data-running={nearby && pageVisible}
          style={{ animationDuration: `${cycle.length * 4.5}s` }}>
          {[false, true].map(duplicate => (
            <div key={String(duplicate)} className={styles.group}
              data-copy={duplicate || undefined} aria-hidden={duplicate || undefined}>
              {cycle.map((brand, index) => {
                const extra = index >= brands.length;
                const copy = duplicate || extra;
                return (
                  <Link key={`${brand.id}-${index}`} href={brandPath(brand.slug)} prefetch={false}
                    className={styles.brand} aria-label={brand.name}
                    data-copy={extra || undefined} aria-hidden={copy || undefined} tabIndex={copy ? -1 : undefined}>
                    <SafeImage src={brand.logo} alt="" fill sizes="(max-width: 599px) 104px, 160px"
                      loading="lazy" className={styles.logo} fallbackVariant="thumbnail" />
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
