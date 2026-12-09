'use client';

import Link from 'next/link';
import { IconArrowUpRight } from '@tabler/icons-react';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import styles from './hot-products.module.css';

export function HotProducts() {
  const { products } = useCatalog();
  const { t } = useLanguage();
  const featured = products.flatMap(product => {
    if (!product.isHot) return [];
    const photo = product.images.find(image => image.url?.trim());
    return photo ? [{ product, photo }] : [];
  }).slice(0, 4);
  if (featured.length === 0) return null;

  return (
    <section
      id="hot-products"
      aria-labelledby="hot-products-title"
      aria-describedby="hot-products-description"
      className={styles.section}
    >
      <div className="site-container-wide">
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <p className={`shiva-eyebrow ${styles.eyebrow}`}>{t('home.hotProducts.eyebrow')}</p>
            <h2 id="hot-products-title" className={styles.title}>{t('home.hotProducts.title')}</h2>
            <p id="hot-products-description" className={styles.subtitle}>{t('home.hotProducts.description')}</p>
          </div>
          <Link href="/products" className={styles.viewAllLink}>
            {t('home.hotProducts.viewMore')}
            <span className={styles.viewAllIcon} aria-hidden="true">
              <IconArrowUpRight size={16} stroke={2} />
            </span>
          </Link>
        </header>

        <ul className={styles.grid} role="list" data-cols={featured.length}>
          {featured.map(({ product, photo }, index) => (
              <li key={product.id} className={styles.gridItem}>
                <Link href={`/products/${encodeURIComponent(product.slug)}`} className={styles.card}>
                  <div className={styles.mediaStage}>
                    <div className={styles.mediaTop}>
                      <span className={styles.cardIndex} aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className={styles.photoBox}>
                      <SafeImage
                        src={photo.url}
                        alt=""
                        fill
                        loading={index < 4 ? 'eager' : 'lazy'}
                        sizes="(min-width: 1180px) 320px, (min-width: 640px) 46vw, 92vw"
                        className={styles.cardImage}
                      />
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <div className={styles.cardInfo}>
                      {product.category?.name && (
                        <p className={`shiva-eyebrow ${styles.cardCategory}`}>
                          <span>{product.category.name}</span>
                        </p>
                      )}
                      <h3 className={styles.cardTitle} title={product.title}>{product.title}</h3>
                    </div>

                    <div className={styles.cardFoot}>
                      <span className={styles.cardActionLabel}>{t('home.hotProducts.viewProduct')}</span>
                      <span className={styles.cardArrow} aria-hidden="true">
                        <IconArrowUpRight size={16} stroke={2} />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}
