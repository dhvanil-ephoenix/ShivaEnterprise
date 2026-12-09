'use client';

import { useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  IconArrowUpRight,
  IconChevronLeft,
  IconChevronRight,
  IconLayoutGrid,
  IconSearch,
  IconTag,
  IconX,
} from '@tabler/icons-react';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import type { DetailedProduct } from '@/types/machinery';
import { buildProductsUrl } from '@/lib/catalog-navigation';
import { contactInquiryHref } from '@/shared/utils/contact-inquiry';
import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';
import { HeroSectionLink } from '@/shared/components/common/hero-section-link';
import { CatalogEmptyState } from '@/shared/components/common/catalog-empty-state';
import { AppButton } from '@/shared/components/common/app-button';
import { AppSelect } from '@/shared/components/common/app-select';
import { SectionEyebrow } from '@/shared/components/common/typography';
import { CatalogHeroImage } from './catalog-hero-image';
import { CatalogProductCard } from './catalog-product-card';
import { revealCatalogItem } from './catalog-reveal';
import {
  buildPaginationRange,
  filterProductsCatalog,
  getOrderedCatalogProducts,
  getProductBrandOptions,
  getProductCategoryOptions,
  getProductsFilterTrail,
  paginateProducts,
  parsePageNumber,
  PRODUCTS_PER_PAGE,
  resolveBrandByParam,
  resolveCategoryByParam,
} from '../lib/products-catalog';
import styles from './catalog-browser.module.css';
import toolbarStyles from './catalog-toolbar.module.css';
import productStyles from './products-catalog-view.module.css';

function getFeaturedSpec(product: DetailedProduct | undefined, powerLabel: string) {
  if (!product) return;
  const horsepower = product.horsepower?.trim();
  if (horsepower) {
    return { key: powerLabel, value: /^\d+(?:\.\d+)?$/.test(horsepower) ? `${horsepower} HP` : horsepower };
  }

  const specs = (product.specSections ?? []).flatMap(section => section.fields)
    .filter(field => field.key.trim() && field.value.trim() && !/^(model|brand|category)$/i.test(field.key.trim()));
  return specs.find(field => /\b(power|hp|lifting capacity|operating weight|working width|digging depth|drive type)\b/i.test(field.key))
    ?? specs[0];
}

export function ProductsCatalogView() {
  const catalog = useCatalog();
  const { t } = useLanguage();
  const searchInputId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [landingMedia, setLandingMedia] = useState<HTMLDivElement | null>(null);

  const params = useSearchParams();
  const categorySlug = params.get('category') ?? '';
  const brandSlug = params.get('brand') ?? '';
  const query = params.get('q') ?? params.get('search') ?? '';
  const page = parsePageNumber(params.get('page'));

  const orderedProducts = useMemo(
    () => getOrderedCatalogProducts(catalog),
    [catalog],
  );

  const resolvedCategory = useMemo(
    () => resolveCategoryByParam(catalog, categorySlug),
    [catalog, categorySlug],
  );
  const effectiveCategorySlug = resolvedCategory?.slug ?? '';

  const resolvedBrand = useMemo(
    () => resolveBrandByParam(catalog, orderedProducts, brandSlug),
    [catalog, orderedProducts, brandSlug],
  );
  const effectiveBrandSlug = resolvedBrand?.slug ?? '';

  const categoryOptions = useMemo(
    () => getProductCategoryOptions(catalog, orderedProducts, resolvedBrand),
    [catalog, orderedProducts, resolvedBrand],
  );

  const brandOptions = useMemo(
    () => getProductBrandOptions(catalog, orderedProducts, resolvedCategory),
    [catalog, orderedProducts, resolvedCategory],
  );

  const filteredProducts = useMemo(
    () =>
      filterProductsCatalog(orderedProducts, catalog, {
        categorySlug: effectiveCategorySlug,
        brandSlug: effectiveBrandSlug,
        query,
      }),
    [orderedProducts, catalog, effectiveCategorySlug, effectiveBrandSlug, query],
  );

  const paged = useMemo(
    () => paginateProducts(filteredProducts, page, PRODUCTS_PER_PAGE),
    [filteredProducts, page],
  );

  const paginationTokens = useMemo(
    () => buildPaginationRange(paged.currentPage, paged.totalPages),
    [paged.currentPage, paged.totalPages],
  );

  const syncHistory = (
    next: { categorySlug: string; brandSlug: string; query: string; page: number },
    replace = false,
  ) => {
    if (typeof window === 'undefined') return;
    const nextUrl = buildProductsUrl(next);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl === currentUrl) return;
    if (replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
  };

  const countLabel = (count: number) =>
    t(
      count === 1
        ? 'catalog.productsPage.model_count_one'
        : 'catalog.productsPage.model_count_many',
      { count },
    );

  const handleCategoryChange = (nextCategory: string) => {
    const nextCatRecord = resolveCategoryByParam(catalog, nextCategory);
    const nextCategorySlug = nextCatRecord?.slug ?? '';
    const nextScopedBrands = getProductBrandOptions(
      catalog,
      orderedProducts,
      nextCatRecord,
    );
    const keepsCurrentBrand = Boolean(
      effectiveBrandSlug &&
        nextScopedBrands.some(
          (option) =>
            option.slug === effectiveBrandSlug || option.id === resolvedBrand?.id,
        ),
    );
    const nextBrandSlug = keepsCurrentBrand ? effectiveBrandSlug : '';
    syncHistory({
      categorySlug: nextCategorySlug,
      brandSlug: nextBrandSlug,
      query,
      page: 1,
    });
  };

  const handleBrandChange = (nextBrand: string) => {
    const nextBrandRecord = resolveBrandByParam(catalog, orderedProducts, nextBrand);
    const nextBrandSlug = nextBrandRecord?.slug ?? '';
    syncHistory({
      categorySlug: effectiveCategorySlug,
      brandSlug: nextBrandSlug,
      query,
      page: 1,
    });
  };

  const handleQueryChange = (nextQuery: string) => {
    syncHistory(
      {
        categorySlug: effectiveCategorySlug,
        brandSlug: effectiveBrandSlug,
        query: nextQuery,
        page: 1,
      },
      true,
    );
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), paged.totalPages);
    if (clamped === paged.currentPage) return;
    syncHistory({
      categorySlug: effectiveCategorySlug,
      brandSlug: effectiveBrandSlug,
      query,
      page: clamped,
    });
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    toolbarRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const resetFilters = () => {
    syncHistory({ categorySlug: '', brandSlug: '', query: '', page: 1 });
    searchRef.current?.focus({ preventScroll: true });
  };

  const featuredProduct = paged.items[0];
  const featuredSpec = getFeaturedSpec(featuredProduct, t('productDetail.detail.power'));
  const photo = featuredProduct?.images[0]?.url ?? null;
  const filterTrail = getProductsFilterTrail(catalog, resolvedCategory, resolvedBrand);
  const breadcrumbs = [
    { label: t('catalog.browser.products'), href: '/products' },
    ...filterTrail.map(({ name, href }) => ({ label: name, href })),
  ];
  const heroTitle = t('catalog.productsPage.hero_title');
  const photoCaption = featuredProduct?.title;
  const photoHref = featuredProduct
    ? `/products/${encodeURIComponent(featuredProduct.slug)}`
    : undefined;
  const featuredMeta =
    featuredProduct?.brand?.name ||
    featuredProduct?.category?.name ||
    t('catalog.productsPage.featured_machine');
  const heroImage = (
    <CatalogHeroImage
      src={photo}
      alt={photoCaption || heroTitle}
      target={landingMedia}
    />
  );

  const hasFilters = Boolean(effectiveCategorySlug || effectiveBrandSlug || query.trim());
  const gridResetKey = `${effectiveCategorySlug}|${effectiveBrandSlug}|${paged.currentPage}|${featuredProduct?.id ?? 'none'}`;
  const inquiryContext = [resolvedBrand?.name, resolvedCategory?.name]
    .filter(Boolean)
    .join(' — ');

  if (!catalog.available || orderedProducts.length === 0) {
    return (
      <div className={`${styles.page} ${styles.unavailable}`}>
        <PageBreadcrumb items={breadcrumbs} />
        <div className="site-container">
          <div className="page-hero-grid">
            <div className="page-hero-title">
              <h1>{heroTitle}</h1>
            </div>
          </div>
          <CatalogEmptyState available={catalog.available} />
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.page} ${styles.detailCatalog}`}>
      <div className={styles.heroRegion}>
        <PageBreadcrumb items={breadcrumbs} />
        <section aria-labelledby="products-catalog-title">
          <div className="site-container">
            <div className="page-hero-grid">
              <div className={styles.heroContent} ref={revealCatalogItem}>
                <div className="page-hero-title">
                  <p className="shiva-eyebrow">
                    {t('catalog.browser.the_machinery_collection')}
                  </p>
                  <h1 id="products-catalog-title">{heroTitle}</h1>
                </div>
                <p className="type-lead page-hero-lead">
                  {t('catalog.productsPage.hero_desc')}
                </p>
                <HeroSectionLink href="#products-toolbar">
                  {t('catalog.browser.browse_models_btn')}
                </HeroSectionLink>
                <dl className={styles.heroStats}>
                  <div>
                    <dt>{t('catalog.browser.models_tab')}</dt>
                    <dd>{filteredProducts.length}</dd>
                  </div>
                  <div>
                    <dt>{t('catalog.browser.categories_tab')}</dt>
                    <dd>{categoryOptions.length}</dd>
                  </div>
                  {featuredSpec && (
                    <div className={styles.featuredSpec}>
                      <dt>{featuredSpec.key} <span>{featuredProduct.title}</span></dt>
                      <dd data-long={featuredSpec.value.length > 10 || undefined}>{featuredSpec.value}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className={styles.heroVisual}>
                <div className={productStyles.heroVisualHeader}>
                  <span className={`shiva-eyebrow ${styles.visualLabel}`}>{featuredMeta}</span>
                  {featuredProduct && (
                    <span className={`type-label ${productStyles.visualCounter}`} aria-hidden="true">
                      #{String(paged.startIndex + 1).padStart(2, '0')}
                    </span>
                  )}
                </div>
                {photoHref ? (
                  <Link className="block" href={photoHref} aria-label={photoCaption}>
                    {heroImage}
                  </Link>
                ) : (
                  heroImage
                )}
                {photoCaption &&
                  (photoHref ? (
                    <Link
                      href={photoHref}
                      className={`${styles.visualCaption} ${productStyles.heroCaptionLink}`}
                    >
                      <span>{photoCaption}</span>
                      <span aria-hidden="true">
                        <IconArrowUpRight size={17} />
                      </span>
                    </Link>
                  ) : (
                    <div className={styles.visualCaption}>
                      <span>{photoCaption}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className={`site-container ${styles.sectionDivider}`} aria-hidden="true" />

      <section
        id="catalog-collection"
        className={styles.collectionSection}
        aria-labelledby="collection-title"
      >
        <div className="site-container">
          <div
            className={`${styles.sectionHeading} ${productStyles.productsSectionHeading}`}
            ref={revealCatalogItem}
          >
            <div>
              <SectionEyebrow
                className={styles.eyebrow}
                text={t('catalog.productsPage.section_eyebrow')}
              />
              <h2 id="collection-title" tabIndex={-1} data-focus-on-anchor>
                {t('catalog.productsPage.section_title')}
              </h2>
            </div>
            <div className={productStyles.headingRightMeta}>
              <span className={toolbarStyles.resultCount} role="status" aria-atomic="true">
                {paged.totalItems > 0
                  ? t('catalog.productsPage.showing_range', {
                      start: paged.startIndex + 1,
                      end: paged.endIndex,
                      total: paged.totalItems,
                    })
                  : t('catalog.productsPage.showing_zero')}
              </span>
              {paged.totalPages > 1 && (
                <span className={`type-label ${productStyles.resultsPageBadge}`}>
                  {t('catalog.productsPage.page_status', {
                    current: paged.currentPage,
                    total: paged.totalPages,
                  })}
                </span>
              )}
              <Link className={styles.textLink} href="/brands">
                {t('brandPage.browse_all')}
                <IconArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            id="products-toolbar"
            ref={toolbarRef}
            tabIndex={-1}
            data-focus-on-anchor
            className={`${toolbarStyles.toolbar} ${productStyles.productsToolbar} ${productStyles.productsToolbarAnchor}`}
          >
            <div className={`${toolbarStyles.search} ${productStyles.productsSearch}`}>
              <label className="sr-only" htmlFor={searchInputId}>
                {t('catalog.productsPage.search_label')}
              </label>
              <IconSearch size={19} aria-hidden="true" />
              <input
                ref={searchRef}
                id={searchInputId}
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                placeholder={t('catalog.productsPage.search_placeholder')}
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    handleQueryChange('');
                    searchRef.current?.focus({ preventScroll: true });
                  }}
                  aria-label={t('catalog.browser.clear_search')}
                >
                  <IconX size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <AppSelect
              ariaLabel={t('catalog.productsPage.filter_category_aria')}
              className={`${toolbarStyles.catalogSelect} ${productStyles.productsSelect} ${effectiveCategorySlug ? toolbarStyles.activeSelect : ''}`}
              value={effectiveCategorySlug}
              onChange={handleCategoryChange}
              options={[
                {
                  value: '',
                  label: t('catalog.productsPage.all_categories'),
                  sublabel: countLabel(orderedProducts.length),
                  icon: <IconLayoutGrid size={15} aria-hidden="true" />,
                },
                ...categoryOptions.map((category) => ({
                  value: category.slug,
                  label: category.name,
                  sublabel: countLabel(category.totalCount),
                  icon: <IconLayoutGrid size={15} aria-hidden="true" />,
                })),
              ]}
            />

            <AppSelect
              ariaLabel={t('catalog.productsPage.filter_brand_aria')}
              className={`${toolbarStyles.catalogSelect} ${productStyles.productsSelect} ${effectiveBrandSlug ? toolbarStyles.activeSelect : ''}`}
              value={effectiveBrandSlug}
              onChange={handleBrandChange}
              align="right"
              options={[
                {
                  value: '',
                  label: t('catalog.productsPage.all_brands'),
                  sublabel: countLabel(
                    resolvedCategory
                      ? filterProductsCatalog(orderedProducts, catalog, {
                          categorySlug: resolvedCategory.slug,
                        }).length
                      : orderedProducts.length,
                  ),
                  icon: <IconTag size={15} aria-hidden="true" />,
                },
                ...brandOptions.map((brand) => ({
                  value: brand.slug,
                  label: brand.name,
                  sublabel: countLabel(brand.count),
                  icon: <IconTag size={15} aria-hidden="true" />,
                })),
              ]}
            />

            {hasFilters && (
              <button
                className={productStyles.inlineReset}
                type="button"
                onClick={resetFilters}
              >
                <IconX size={15} aria-hidden="true" />
                {t('catalog.browser.reset_filters')}
              </button>
            )}
          </div>

          {paged.items.length > 0 ? (
            <>
              <div key={gridResetKey} className={styles.cardsGrid} data-flight-grid>
                {paged.items.map((product, index) => (
                  <CatalogProductCard
                    key={product.id}
                    product={product}
                    index={paged.startIndex + index}
                    landingRef={
                      photo && product.id === featuredProduct?.id
                        ? setLandingMedia
                        : undefined
                    }
                  />
                ))}
              </div>

              {paged.totalPages > 1 && (
                <nav
                  className={productStyles.paginationNav}
                  aria-label={t('catalog.productsPage.pagination_aria')}
                >
                  <span className={`type-helper ${productStyles.paginationSummary}`}>
                    {t('catalog.productsPage.page_status', {
                      current: paged.currentPage,
                      total: paged.totalPages,
                    })}
                    {' · '}
                    {t('catalog.productsPage.showing_range', {
                      start: paged.startIndex + 1,
                      end: paged.endIndex,
                      total: paged.totalItems,
                    })}
                  </span>

                  <div className={productStyles.paginationControls}>
                    <button
                      type="button"
                      className={productStyles.pageArrowButton}
                      disabled={paged.currentPage <= 1}
                      onClick={() => handlePageChange(paged.currentPage - 1)}
                      aria-label={t('catalog.productsPage.prev_page')}
                    >
                      <IconChevronLeft size={17} aria-hidden="true" />
                      <span className={productStyles.pageArrowLabel}>
                        {t('catalog.productsPage.prev_page')}
                      </span>
                    </button>

                    <div className={productStyles.pageNumbers}>
                      {paginationTokens.map((token, tokenIndex) =>
                        token === 'ellipsis' ? (
                          <span
                            key={`ellipsis-${tokenIndex}`}
                            className={productStyles.pageEllipsis}
                            aria-hidden="true"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={token}
                            type="button"
                            className={`${productStyles.pageButton} ${
                              token === paged.currentPage
                                ? productStyles.pageButtonActive
                                : ''
                            }`}
                            aria-label={t('catalog.productsPage.go_to_page', {
                              page: token,
                            })}
                            aria-current={
                              token === paged.currentPage ? 'page' : undefined
                            }
                            onClick={() => handlePageChange(token)}
                          >
                            {token}
                          </button>
                        ),
                      )}
                    </div>

                    <button
                      type="button"
                      className={productStyles.pageArrowButton}
                      disabled={paged.currentPage >= paged.totalPages}
                      onClick={() => handlePageChange(paged.currentPage + 1)}
                      aria-label={t('catalog.productsPage.next_page')}
                    >
                      <span className={productStyles.pageArrowLabel}>
                        {t('catalog.productsPage.next_page')}
                      </span>
                      <IconChevronRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : (
            <div className={styles.empty} role="status">
              <IconSearch size={32} aria-hidden="true" />
              <h3>{t('catalog.browser.no_matches')}</h3>
              <p className="type-helper description-copy">
                {t('catalog.browser.search_another')}
              </p>
              <button type="button" onClick={resetFilters}>
                {t('catalog.browser.clear_filters')}
                <IconArrowUpRight size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      <section className={styles.inquirySection}>
        <div className={`site-container ${styles.inquiryInner}`}>
          <div>
            <SectionEyebrow
              className={styles.eyebrow}
              darkBg
              text={t('catalog.browser.selection_support')}
            />
            <h2>{t('catalog.browser.not_sure_start')}</h2>
            <p className="type-description">{t('catalog.browser.help_desc')}</p>
          </div>
          <AppButton
            href={contactInquiryHref({ product: inquiryContext || undefined })}
            className={styles.catalogActionButton}
            variant="white"
            color="var(--shiva-white)"
            size="md"
            label={t('catalog.browser.help_me_choose')}
          />
        </div>
      </section>
    </div>
  );
}
