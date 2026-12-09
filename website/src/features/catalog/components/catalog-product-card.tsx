'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/language-context';
import { contactInquiryHref } from '@/shared/utils/contact-inquiry';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import type { DetailedProduct } from '@/types/machinery';
import { CatalogCardFace } from './catalog-card-caption';
import { revealCatalogCard } from './catalog-reveal';
import styles from './catalog-cards.module.css';

export function CatalogProductCard({ product, index, landingRef }: {
  product: DetailedProduct;
  index?: number;
  landingRef?: (node: HTMLDivElement | null) => void;
}) {
  const { t } = useLanguage();
  const tags = [...new Set([product.horsepower, product.variant, product.series?.name].filter((tag): tag is string => !!tag))];
  return (
    <article className={styles.modelCard} data-landing-card={landingRef ? true : undefined}
      ref={landingRef ? undefined : revealCatalogCard}>
      <Link href={`/products/${encodeURIComponent(product.slug)}`} className={styles.modelLink}
        aria-label={`${t('catalog.browser.view_details')}: ${product.title}`}>
        <CatalogCardFace title={product.title} label={product.brand?.name || product.category?.name || t('catalog.browser.model')}
          tags={tags} description={product.descriptionIntro}
          media={<div className={styles.media} ref={landingRef}>
            <SafeImage key={product.images[0]?.url || 'empty'} src={product.images[0]?.url} transparentProduct
              alt={product.title} fill priority={!!landingRef || index === 0}
              sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw" className="object-contain" />
            {index !== undefined && <span className={styles.cardIndex} aria-hidden="true">#{String(index + 1).padStart(2, '0')}</span>}
          </div>} />
      </Link>
      <Link className={styles.quote} href={contactInquiryHref({ product: product.title })}>
        {t('catalog.browser.get_quote')}
      </Link>
    </article>
  );
}
