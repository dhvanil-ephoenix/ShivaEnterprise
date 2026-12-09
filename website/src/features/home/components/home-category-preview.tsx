'use client';

import Link from 'next/link';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import { categoryPath } from '@/lib/catalog-navigation';
import { CatalogEmptyState } from '@/shared/components/common/catalog-empty-state';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { AppButton } from '@/shared/components/common/app-button';
import styles from './home-category-preview.module.css';

export function HomeCategoryPreview() {
  const catalog = useCatalog();
  const { t } = useLanguage();
  const categories = catalog.categories.filter(category => !category.parentId).slice(0, 3);

  return (
    <section id="models" className={styles.section} aria-labelledby="home-category-heading">
      <div className={`l-wrap ${styles.container}`}>
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{t('home.categories.our_product_range')}</p>
            <h2 id="home-category-heading" className={styles.heading}>
              {t('home.categories.explore_by')} <span>{t('home.categories.category')}</span>
            </h2>
            <p className={`description-copy ${styles.description}`}>{t('home.categories.wide_range_of_construction_and_agri')}</p>
          </div>
          <AppButton href="/products" variant="dark" ariaLabel={t('home.categories.view_all_categories')}>
            {t('home.categories.view_more')}
          </AppButton>
        </div>

        <div className={styles.cards}>
          {categories.map((category, index) => (
            <article key={category.id} className={styles.card}>
              <Link href={categoryPath(category.slug)} className={styles.image} aria-label={category.name}>
                <SafeImage
                  src={category.imageUrl?.trim() || undefined}
                  alt={category.name}
                  fill
                  sizes="(max-width: 760px) 100vw, (max-width: 1440px) 60vw, 820px"
                  className={styles.photo}
                />
              </Link>
              <div className={styles.content}>
                <span className={styles.index} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p className={styles.eyebrow}>{t('home.categories.category')}</p>
                  <h3 className={styles.name}><Link href={categoryPath(category.slug)}>{category.name}</Link></h3>
                  <p className={styles.count}>
                    {t(category.productCount === 1 ? 'nav.megaMenu.model_count_one' : 'nav.megaMenu.model_count', { count: category.productCount })}
                  </p>
                </div>
              </div>
            </article>
          ))}
          {!categories.length && <CatalogEmptyState available={catalog.available} compact />}
        </div>
      </div>
    </section>
  );
}
