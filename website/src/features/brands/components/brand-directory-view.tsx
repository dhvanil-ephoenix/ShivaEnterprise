'use client';

import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';
import { HeroSectionLink } from '@/shared/components/common/hero-section-link';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { IconArrowUpRight, IconSearch } from '@tabler/icons-react';
import { brandDirectoryCardId, type BrandItem } from '@/config/brands';
import { buildBrandDirectoryItems } from '@/features/brands/lib/brand-directory';
import { brandPath } from '@/lib/catalog-navigation';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import styles from './brand-pages.module.css';
import { BrandCompass } from './brand-compass';
import { CatalogCardFace } from '@/features/catalog/components/catalog-card-caption';
import { revealCatalogItem } from '@/features/catalog/components/catalog-reveal';
import cardStyles from '@/features/catalog/components/catalog-cards.module.css';

export interface BrandDirectoryItem extends BrandItem {
  modelCount: number;
  modelPreview: string;
}

export function BrandDirectoryView({ brands: initialBrands }: { brands: readonly BrandDirectoryItem[] }) {
  const { t } = useLanguage();
  const catalog = useCatalog();
  const [query, setQuery] = useState('');
  const brands = useMemo(
    () => (catalog.available ? buildBrandDirectoryItems(catalog) : initialBrands),
    [catalog, initialBrands],
  );
  const visibleBrands = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return brands;
    return brands.filter((brand) =>
      `${brand.name} ${brand.slug}`.toLocaleLowerCase().includes(normalized),
    );
  }, [brands, query]);

  return (
    <div className={styles.page}>
      <section className={styles.directoryHero} aria-labelledby="brand-directory-title">
        <div className={styles.heroGlow} aria-hidden="true" />
        <PageBreadcrumb items={[{ label: t('navbar.brands') }]} />
        <div className={`site-container ${styles.heroContent}`}>
          <div className="page-hero-grid">
            <div>
              <div className="page-hero-title">
                <p className="shiva-eyebrow">{t('brandPage.eyebrow')}</p>
                <h1 id="brand-directory-title">{t('brandPage.title')}</h1>
              </div>
              <p className="type-lead page-hero-lead">
                {t('brandPage.description')}
              </p>
              <HeroSectionLink href="#brand-list">
                {t('brandPage.directory_title')}
              </HeroSectionLink>
            </div>

            <BrandCompass brands={brands} />
          </div>
        </div>
      </section>

      <section className={styles.directorySection} aria-labelledby="brand-list-title">
        <div className="site-container">
          <div id="brand-list" tabIndex={-1} role="group" aria-labelledby="brand-list-title"
            data-focus-on-anchor className={styles.directoryHeading}>
            <div>
              <p className={`${styles.eyebrow} shiva-eyebrow`}>{t('brandPage.directory_label')}</p>
              <h2 id="brand-list-title">{t('brandPage.directory_title')}</h2>
            </div>
            <div className={styles.searchGroup}>
              <label className={styles.srOnly} htmlFor="brand-search">
                {t('brandPage.search_label')}
              </label>
              <IconSearch size={19} aria-hidden="true" />
              <input
                id="brand-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('brandPage.search_placeholder')}
                autoComplete="off"
              />
            </div>
          </div>

          <p className={styles.resultCount} aria-live="polite">
            {t('brandPage.showing_count', { shown: visibleBrands.length, total: brands.length })}
          </p>

          {visibleBrands.length ? (
            <div className={styles.brandGrid}>
              {visibleBrands.map((brand, index) => (
                <Link
                  key={brand.id}
                  id={brandDirectoryCardId(brand.slug)}
                  data-focus-on-anchor
                  href={brandPath(brand.slug)}
                  className={`${cardStyles.collectionCard} ${styles.brandCard}`}
                  ref={revealCatalogItem}
                  aria-label={`${t('brandPage.view_brand')}: ${brand.name}`}
                >
                  <CatalogCardFace title={brand.name} label={t('brandPage.directory_label')} description={brand.modelPreview}
                    tags={[t(brand.modelCount === 1 ? 'brandPage.models_count_one' : 'brandPage.models_count', { count: brand.modelCount })]}
                    media={<div className={styles.brandVisual}>
                      <span className={cardStyles.cardIndex} aria-hidden="true">#{String(index + 1).padStart(2, '0')}</span>
                      <div className={styles.logoFrame}>
                        <SafeImage
                          src={brand.logo}
                          alt={brand.name}
                          fill
                          sizes="205px"
                          className="object-contain"
                          fallbackVariant="brand"
                        />
                      </div>
                    </div>} />
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.noResults} role="status">
              <IconSearch size={28} aria-hidden="true" />
              <h3>{t('brandPage.no_search_results')}</h3>
              <p className="description-copy">{t('brandPage.try_another')}</p>
            </div>
          )}
        </div>
      </section>

      <section className={styles.directoryCta}>
        <div className={`site-container ${styles.ctaInner}`}>
          <div>
            <p className={`${styles.eyebrow} shiva-eyebrow`}>{t('brandPage.detail_eyebrow')}</p>
            <h2>{t('brandPage.help_title')}</h2>
            <p className="description-copy">{t('brandPage.help_description')}</p>
          </div>
          <Link href="/contact#contact-form" className={styles.ctaButton}>
            {t('brandPage.help_action')}
            <span><IconArrowUpRight size={19} aria-hidden="true" /></span>
          </Link>
        </div>
      </section>
    </div>
  );
}
