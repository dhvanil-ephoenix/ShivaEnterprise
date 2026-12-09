'use client';

import { recordSiteEvent } from '@/lib/site-events';

import { SpecificationInquiry } from './specification-inquiry';

import Link from 'next/link';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLenis } from 'lenis/react';
import {
  IconArrowLeft,
  IconArrowUpRight,
  IconBrandWhatsapp,
  IconChevronDown,
  IconDownload,
} from '@tabler/icons-react';
import type { DetailedProduct } from '@/types/machinery';
import { useLanguage } from '@/context/language-context';
import { contactInquiryHref } from '@/shared/utils/contact-inquiry';
import { useCatalog } from '@/context/catalog-context';
import { siteConfig } from '@/config/site.config';
import { categoryPath, getProductCollectionLabels } from '@/lib/catalog-navigation';
import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';
import { HeroSectionLink } from '@/shared/components/common/hero-section-link';
import { CatalogEmptyState } from '@/shared/components/common/catalog-empty-state';
import { ProductImageGallery } from './product-image-gallery';
import { revealCatalogItem } from './catalog-reveal';
import { RelatedProductsSection } from './related-products-section';
import styles from './product-detail.module.css';

export function ProductCatalogUnavailable() {
  const { t } = useLanguage();
  const title = t('catalog.browser.products');

  return (
    <>
      <PageBreadcrumb items={[{ label: title }]} />
      <div className="site-container pb-[var(--space-section-compact)]">
        <div className="page-hero-grid">
          <div className="page-hero-title"><h1>{title}</h1></div>
        </div>
        <CatalogEmptyState available={false} />
      </div>
    </>
  );
}

interface ProductDetailViewProps {
  origin: string;
  product: DetailedProduct;
  relatedProducts?: DetailedProduct[];
}

const productSectionIds = ['overview', 'specifications', 'related-products'] as const;
type ProductSectionId = typeof productSectionIds[number];

function sectionNavOffset(nav: HTMLElement | null) {
  if (!nav) return 20;
  const stickyTop = Number.parseFloat(getComputedStyle(nav).top) || 0;
  return stickyTop + nav.getBoundingClientRect().height + 20;
}

export function ProductDetailView({
  origin,
  product: initialProduct,
  relatedProducts = [],
}: ProductDetailViewProps) {
  const { t } = useLanguage();
  const catalog = useCatalog();
  const lenis = useLenis();
  const sectionNavRef = useRef<HTMLElement>(null);
  const [activeSection, setActiveSection] = useState<ProductSectionId>('overview');

  // Follow live catalog updates, including unpublishing and removed media.
  const product = catalog.products.find((item) => item.id === initialProduct.id);
  const sections = (product?.specSections ?? [])
    .map((section) => ({
      ...section,
      fields: section.fields.filter((field) => field.key.trim() && field.value.trim()),
    }))
    .filter((section) => section.fields.length);
  const liveRelated = relatedProducts.flatMap((item) => {
    const live = catalog.products.find((candidate) => candidate.id === item.id);
    return live ? [live] : [];
  });
  const productAvailable = catalog.available && Boolean(product);
  const hasSpecifications = sections.length > 0;
  const hasRelatedProducts = liveRelated.length > 0;

  useEffect(() => {
    const nav = sectionNavRef.current;
    if (!productAvailable || !nav) return;

    const targets = productSectionIds.flatMap((id) => {
      const section = document.getElementById(id);
      return section ? [{ id, section }] : [];
    });
    let frame: number | null = null;

    function updateSection() {
      frame = null;
      const threshold = sectionNavOffset(nav) + 1;
      let current: ProductSectionId = 'overview';
      for (const { id, section } of targets) {
        if (section.getBoundingClientRect().top <= threshold) current = id;
      }
      setActiveSection(current);
    }

    function scheduleUpdate() {
      if (frame === null) frame = requestAnimationFrame(updateSection);
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    const resize = new ResizeObserver(scheduleUpdate);
    resize.observe(nav);
    if (nav.parentElement) resize.observe(nav.parentElement);
    targets.forEach(({ section }) => resize.observe(section));
    scheduleUpdate();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      resize.disconnect();
    };
  }, [productAvailable, product?.id, hasSpecifications, hasRelatedProducts]);

  useEffect(() => {
    const link = sectionNavRef.current?.querySelector('[aria-current="location"]');
    const row = link?.parentElement;
    if (!link || !row || row.scrollWidth <= row.clientWidth) return;

    // Keep the selected mobile pill visible by scrolling only the navigation row.
    const rowBounds = row.getBoundingClientRect();
    const linkBounds = link.getBoundingClientRect();
    if (linkBounds.left < rowBounds.left) {
      row.scrollLeft += linkBounds.left - rowBounds.left;
    } else if (linkBounds.right > rowBounds.right) {
      row.scrollLeft += linkBounds.right - rowBounds.right;
    }
  }, [activeSection, productAvailable, hasSpecifications, hasRelatedProducts]);

  const scrollToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(event.currentTarget.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    const offset = sectionNavOffset(sectionNavRef.current);
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.history.replaceState(window.history.state, '', event.currentTarget.hash);
    target.focus({ preventScroll: true });
    if (lenis) {
      lenis.scrollTo(top, { duration: 1.1, immediate: reducedMotion, force: true });
    } else {
      window.scrollTo({
        top,
        behavior: reducedMotion ? 'instant' : 'smooth',
      });
    }
  };
  if (!catalog.available || !product) {
    return (
      <div className={`${styles.page} ${styles.unavailable}`}>
        <PageBreadcrumb items={[
          { label: t('catalog.browser.products'), href: '/products' },
          { label: initialProduct.title },
        ]} />
        <div className="site-container">
          <div className="page-hero-grid">
            <div className="page-hero-title"><h1>{initialProduct.title}</h1></div>
          </div>
          <CatalogEmptyState available={catalog.available} />
        </div>
      </div>
    );
  }

  const description = product.descriptionIntro?.trim();
  const categoryHref = categoryPath(product.category?.slug || product.category?.id || '');
  const brandName = product.brand?.name;
  const breadcrumbs = [
    { label: t('catalog.browser.products'), href: '/products' },
    ...getProductCollectionLabels(catalog, product).map((label) => ({ label })),
    { label: product.title },
  ];
  const facts = [
    { label: t('productDetail.detail.power'), value: product.horsepower },
    { label: t('productDetail.detail.variant'), value: product.variant },
    { label: t('productDetail.detail.series'), value: product.series?.name },
    { label: t('productDetail.detail.category'), value: product.category?.name },
  ].filter((fact) => fact.value?.trim());
  const whatsappHref = `${siteConfig.contact.whatsappLink}?text=${encodeURIComponent(t('productDetail.detail.whatsapp_intro', { company: siteConfig.name, product: product.title, url: `${origin}/products/${encodeURIComponent(product.slug)}` }))}`;

  return (
    <div className={styles.page}>
      <PageBreadcrumb items={breadcrumbs} />
      <section className={styles.hero} aria-labelledby="product-title">
        <div className="site-container">
          <div className={styles.heroGrid}>
            <ProductImageGallery
              key={product.images.map((image) => `${image.id}:${image.url}`).join('|')}
              images={product.images}
              title={product.title}
            />
            <div className={styles.summary} ref={revealCatalogItem}>
              <div className="page-hero-title">
                <p className="shiva-eyebrow">
                  {brandName || t('productDetail.detail.machinery_collection')}
                </p>
                <h1 id="product-title">{product.title}</h1>
              </div>
              {product.series?.name && (
                <p className={styles.modelLine}>
                  {product.series.name}
                  {product.variant ? ` / ${product.variant}` : ''}
                </p>
              )}
              {description && (
                <p className={`${styles.intro} type-lead page-hero-lead`}>
                  {description.length > 220
                    ? `${description.slice(0, 217).trimEnd()}…`
                    : description}
                </p>
              )}
              {facts.length > 0 && (
                <dl className={styles.facts}>
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {!!product.colours?.length && (
                <div className={styles.colours}>
                  <span>{t('productDetail.detail.available_colours')}</span>
                  <div>
                    {product.colours.map((colour, index) => (
                      <span
                        className={styles.colour}
                        key={`${colour}-${index}`}
                      >
                        {/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(colour) && (
                          <i style={{ backgroundColor: colour }} aria-hidden />
                        )}
                        {colour}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className={styles.actions}>
                <Link
                  className={styles.primaryButton}
                  href={contactInquiryHref({ product: product.title })}
                >
                  {t('productDetail.detail.request_quote')}
                  <span>
                    <IconArrowUpRight size={21} aria-hidden />
                  </span>
                </Link>
              </div>
              <section className={styles.resources} aria-labelledby="product-resources-title">
                <p className={`${styles.resourceLabel} shiva-eyebrow`} id="product-resources-title">
                  {t('productDetail.detail.resources')}
                </p>
                <div className={styles.summaryLinks}>
                  <a
                    href={whatsappHref}
                    onClick={() => recordSiteEvent('whatsapp_inquiry_open', { model: product.slug })}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconBrandWhatsapp size={16} aria-hidden />
                    {t('productDetail.detail.chat_whatsapp')}
                  </a>
                  {product.specPdfUrl && (
                    <a
                      href={product.specPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                    >
                      <IconDownload size={16} aria-hidden />
                      {t('productDetail.detail.download_brochure')}
                      <span>{t('common.pdf')}</span>
                    </a>
                  )}
                </div>
              </section>
              <HeroSectionLink href={sections.length ? '#specifications' : '#overview'} onClick={scrollToSection}>
                {t(sections.length ? 'productDetail.detail.view_specifications' : 'productDetail.detail.overview')}
              </HeroSectionLink>
              <p className={`${styles.assistance} type-helper`}>
                {t('productDetail.detail.need_help_choosing')}{' '}
                <a href={`tel:${siteConfig.contact.primaryPhoneRaw}`}>
                  {t('productDetail.detail.talk_to_team')}
                  <IconArrowUpRight size={13} aria-hidden />
                </a>
              </p>
            </div>
          </div>
          <Link className={styles.backLink} href="/products">
            <IconArrowLeft size={16} aria-hidden />
            {t('productDetail.detail.back_to')}{' '}
            {t('catalog.browser.products')}
          </Link>
        </div>
      </section>

      <nav
        ref={sectionNavRef}
        className={styles.sectionNav}
        aria-label={t('productDetail.detail.product_info')}
      >
        <div className="site-container">
          <a href="#overview" aria-current={activeSection === 'overview' ? 'location' : undefined} onClick={scrollToSection} data-managed-scroll>
            {t('productDetail.detail.overview')}
          </a>
          {sections.length > 0 && (
            <a href="#specifications" aria-current={activeSection === 'specifications' ? 'location' : undefined} onClick={scrollToSection} data-managed-scroll>
              {t('productDetail.detail.specifications')}
              <span>{sections.length.toString().padStart(2, '0')}</span>
            </a>
          )}
          {liveRelated.length > 0 && (
            <a href="#related-products" aria-current={activeSection === 'related-products' ? 'location' : undefined} onClick={scrollToSection} data-managed-scroll>
              {t('productDetail.detail.related_machinery')}
            </a>
          )}
          <Link className={styles.sectionQuote} href={contactInquiryHref({ product: product.title })}>
            {t('productDetail.detail.request_quote')}
            <IconArrowUpRight size={17} aria-hidden />
          </Link>
        </div>
      </nav>

      <section
        id="overview"
        tabIndex={-1}
        className={`${styles.section} ${styles.overview}`}
        aria-labelledby="overview-title"
      >
        <div className={`site-container ${styles.overviewGrid}`}>
          <div>
            <p className={`${styles.sectionLabel} shiva-eyebrow`}>
              01 / {t('productDetail.detail.the_details')}
            </p>
            <h2 id="overview-title" className={styles.sectionTitle} ref={revealCatalogItem}>
              {t('productDetail.detail.closer_look')}
            </h2>
          </div>
          <div>
            {description ? (
              <p className={`${styles.description} type-description`}>{description}</p>
            ) : (
              <p className={`${styles.description} type-description`}>
                  {[product.title, brandName, product.category?.name, ...facts.map(fact => `${fact.label}: ${fact.value}`)].filter(Boolean).join(' · ')}. {t('productDetail.detail.inquiry_note')}
              </p>
            )}
            <dl className={styles.identity}>
              {product.brand?.name && (
                <div>
                  <dt>{t('productDetail.detail.manufacturer')}</dt>
                  <dd>{product.brand.name}</dd>
                </div>
              )}
              {product.category?.name && (
                <div>
                  <dt>{t('productDetail.detail.machine_type')}</dt>
                  <dd>{product.category.name}</dd>
                </div>
              )}
              {product.series?.name && (
                <div>
                  <dt>{t('productDetail.detail.product_series')}</dt>
                  <dd>{product.series.name}</dd>
                </div>
              )}
              {product.variant && (
                <div>
                  <dt>{t('productDetail.detail.model_variant')}</dt>
                  <dd>{product.variant}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </section>

      {sections.length > 0 && (
        <section
          id="specifications"
          tabIndex={-1}
          className={`${styles.section} ${styles.specifications}`}
          aria-labelledby="specifications-title"
        >
          <div className={`site-container ${styles.specGrid}`}>
            <div className={styles.specIntro} ref={revealCatalogItem}>
              <p className={`${styles.sectionLabel} shiva-eyebrow`}>
                02 / {t('productDetail.detail.technical_info')}
              </p>
              <h2 id="specifications-title" className={styles.sectionTitle}>
                {t('productDetail.detail.built_into')}
                <br />
                {t('productDetail.detail.every_detail')}
              </h2>
              <p className={`${styles.muted} type-compact-description`}>
                {t('productDetail.detail.explore_specs')}{' '}
                {product.title}.
              </p>
            </div>
            <div className={styles.specList}>
              {sections.map((section, index) => (
                <details
                  key={`${section.name}-${index}`}
                  className={styles.specGroup}
                  ref={revealCatalogItem}
                  open
                >
                  <summary>
                    <span className={styles.specNumber}>
                      {(index + 1).toString().padStart(2, '0')}
                    </span>
                    <h3>{section.name}</h3>
                    <IconChevronDown size={19} aria-hidden />
                  </summary>
                  <dl className={styles.specRows}>
                    {section.fields.map((field, fieldIndex) => (
                      <div key={`${field.key}-${fieldIndex}`}>
                        <dt>{field.key}</dt>
                        <dd>{field.value}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              ))}
            </div>
          </div>
          {sections.length > 0 && (
            <div className={`site-container ${styles.specInquiryWrap}`}>
              <SpecificationInquiry key={product.id} product={product} sections={sections} />
            </div>
          )}
        </section>
      )}

      <RelatedProductsSection
        products={liveRelated}
        categoryHref={categoryHref}
        sectionNumber={sections.length ? 3 : 2}
      />

      <div className={styles.mobileAction} data-mobile-product-actions>
        <div>
          <small>
            {product.brand?.name ||
              t('productDetail.detail.company_brand')}
          </small>
          <strong>{product.title}</strong>
        </div>
        <Link href={contactInquiryHref({ product: product.title })}>
          {t('productDetail.detail.request_quote')}
          <IconArrowUpRight size={18} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
