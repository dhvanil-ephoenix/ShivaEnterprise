'use client';

import Link from 'next/link';
import { IconArrowUpRight } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { CatalogProductCard } from './catalog-product-card';
import type { DetailedProduct } from '@/types/machinery';
import layoutStyles from './product-detail.module.css';
import catalogStyles from './catalog-browser.module.css';
import styles from './related-products-section.module.css';

interface RelatedProductsSectionProps {
  products: readonly DetailedProduct[];
  categoryHref: string;
  sectionNumber: number;
}

export function RelatedProductsSection({
  products,
  categoryHref,
  sectionNumber,
}: RelatedProductsSectionProps) {
  const { t } = useLanguage();

  if (!products.length) return null;

  return (
    <section
      id="related-products"
      tabIndex={-1}
      className={layoutStyles.section}
      aria-labelledby="related-title"
    >
      <div className="site-container">
        <div className={styles.sectionHeading}>
          <div>
            <p className={`${layoutStyles.sectionLabel} shiva-eyebrow`}>
              {sectionNumber.toString().padStart(2, '0')} /{' '}
              {t('productDetail.detail.keep_exploring')}
            </p>
            <h2 id="related-title" className={layoutStyles.sectionTitle}>
              {t('productDetail.detail.more_in_collection')}
            </h2>
          </div>
          <Link className={styles.textLink} href={categoryHref}>
            {t('productDetail.detail.view_collection')}
            <IconArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
        <div className={catalogStyles.cardsGrid}>
          {products.map((product) => (
            <CatalogProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
