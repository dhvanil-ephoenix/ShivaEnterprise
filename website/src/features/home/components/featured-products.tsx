'use client';

import { useCatalog } from '@/context/catalog-context';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion, type Variants } from 'framer-motion';
import {
  IconArrowRight,
} from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { AppSelect } from '@/shared/components/common/app-select';
import { FeaturedProductDescriptionModal } from './featured-product-description-modal';
import { FeaturedRelatedProducts } from './featured-related-products';
import { getTransparentProductImageUrl } from '@/shared/utils/product-image';
import styles from './featured-products.module.css';

/* Editorial machinery showcase colors and shared entrance motion. */
const EASE = [0.16, 1, 0.3, 1] as const;
const CONTAINER = 'site-container';
const SECTION = 'relative w-full overflow-x-clip bg-[var(--home-gold-light)]';
const H2 =
  'leading-[1.12] tracking-[-0.035em] text-black';

/* Light pill + dark arrow, used on the feature card. */
const BTN_YELLOW =
  'group inline-flex h-12 cursor-pointer items-center justify-center gap-3 rounded-full bg-white pl-6 pr-2 text-sm font-bold text-black no-underline transition-colors duration-200 hover:bg-[var(--home-gold-light)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-14 sm:pl-7';

/* ---- animation variants ---- */
const stack: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
const fromRight: Variants = {
  hidden: { opacity: 0, x: 60 },
  show: { opacity: 1, x: 0, transition: { duration: 0.8, ease: EASE } },
};
const panelStack: Variants = {
  hidden: { opacity: 0, y: 40 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE, when: 'beforeChildren', staggerChildren: 0.08 },
  },
};
export function FeaturedProducts() {
  const { t } = useLanguage();
  const reduce = !!useReducedMotion();
  const catalog = useCatalog();
  const sectionRef = useRef<HTMLElement>(null);
  const liveProducts = catalog.products;
  const tabs = catalog.categories
    .filter((c) => !c.parentId)
    .map((c) => ({ key: c.slug, label: c.name }));
  const [activeTab, setActiveTab] = useState<string>('');
  const [isDescriptionModalOpen, setIsDescriptionModalOpen] = useState(false);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const header = document.querySelector<HTMLElement>('.site-header-navbar');
    if (!section || !header) return;
    const update = () => {
      const position = getComputedStyle(header).position;
      const height = position === 'fixed' || position === 'sticky'
        ? header.getBoundingClientRect().height
        : 0;
      section.style.setProperty('--featured-header-height', `${height}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isDescriptionModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDescriptionModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDescriptionModalOpen]);

  /* ---------- category selection and featured product ---------- */
  const selectedCategory = activeTab
    ? catalog.categories.find((c) => c.slug === activeTab || c.id === activeTab)
    : catalog.categories.find((c) => c.slug === tabs[0]?.key);
  const activeCategory = tabs.find((item) => item.key === selectedCategory?.slug || item.key === activeTab) || tabs[0];
  const categoryIds = new Set(selectedCategory ? [selectedCategory.id] : []);
  for (let size = -1; size !== categoryIds.size;) {
    size = categoryIds.size;
    for (const c of catalog.categories) if (c.parentId && categoryIds.has(c.parentId)) categoryIds.add(c.id);
  }
  const categoryProducts = selectedCategory && categoryIds.size
    ? liveProducts.filter((p) => p.category && categoryIds.has(p.category.id))
    : liveProducts;
  const heroProduct = categoryProducts[0] || (!selectedCategory ? liveProducts[0] : undefined);
  const heroImageUrl = getTransparentProductImageUrl(heroProduct?.images[0]?.url, { forceBackgroundRemoval: true, width: 1000 });
  const relatedProducts = (selectedCategory ? categoryProducts : liveProducts)
    .filter((product) => product.id !== heroProduct?.id)
    .slice(0, 3);

  const descText =
    heroProduct?.descriptionIntro ||
    t('home.featured.details_are_currently_unavailable_p');
  const hasLongDesc = (heroProduct?.descriptionIntro || '').trim().length > 80;

  return (
    <section id="featured" ref={sectionRef} className={`${SECTION} ${styles.section}`} suppressHydrationWarning>
      <div className={`${CONTAINER} ${styles.container}`}>
        {/* ================= COLLECTION HEADER ================= */}
        <motion.div
          variants={stack}
          initial={reduce ? 'show' : 'hidden'}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className={styles.header}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <motion.p variants={rise} className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-[var(--home-muted)]">
                {siteConfig.name} <span className="mx-2 text-[#9a7937]">/</span> {t('home.featured.machinery_collection')}
              </motion.p>
              <motion.h2 variants={rise} className={H2}>
                {t('home.featured.built_for')}{' '}
                <span className={styles.titleAccent}>{t('home.featured.every_terrain')}</span>
              </motion.h2>
              <motion.p variants={rise} className="mt-3 max-w-[58ch] type-lead text-[var(--home-muted)]">
                {t('home.featured.powerful_reliable_and_export-ready_')}
              </motion.p>
            </div>
          </div>

          <motion.div variants={rise} className={`mt-7 border-y border-black/10 py-3 ${styles.categories}`}>
            <label htmlFor="featured-category-select" className={styles.categoryLabel}>
              <span>{t('home.featured.explore_by_category')}</span>
              <span className={styles.categoryCount}>{String(tabs.length).padStart(2, '0')}</span>
            </label>
            <div className={styles.selectWrap}>
              <AppSelect
                id="featured-category-select"
                className={styles.categoryAppSelect}
                triggerClassName={styles.categorySelect}
                dropdownClassName={styles.categoryDropdown}
                value={activeCategory?.key || ''}
                onChange={setActiveTab}
                ariaLabel={t('home.featured.select_category_aria')}
                options={tabs.map((tab, idx) => ({
                  value: tab.key,
                  label: `${String(idx + 1).padStart(2, '0')}  ·  ${tab.label}`,
                }))}
                size="md"
                maxHeight={280}
              />
            </div>
          </motion.div>
        </motion.div>

        {/* ================= FEATURED MACHINERY ================= */}
        <motion.div
          variants={panelStack}
          initial={false}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className={`relative grid grid-cols-1 items-center gap-3 bg-transparent text-white sm:grid-cols-[0.9fr_1.1fr] ${styles.feature}`}
        >
          <span aria-hidden="true" className={styles.featureGlow} />
          <span aria-hidden="true" className={styles.featureRing} />
          <div className={`relative z-10 flex flex-col items-start ${styles.featureCopy}`}>
            <motion.span
              variants={rise}
              className="shiva-eyebrow text-white/80"
            >
              {t('home.featured.featured_product')}
            </motion.span>

            <AnimatePresence mode="wait" initial={false}>
              <motion.h3
                variants={rise}
                key={heroProduct?.id || 'featured-title'}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: reduce ? 0 : 0.32, ease: EASE }}
                className={`mt-4 line-clamp-2 leading-[1.08] tracking-tight text-white ${styles.featureTitle}`}
              >
                {heroProduct?.title || t('home.featured.content_unavailable')}
              </motion.h3>
            </AnimatePresence>

            <motion.div variants={rise} className="mt-4 flex items-center gap-2.5 text-sm font-semibold text-white/65">
              <span>{heroProduct?.horsepower ? `${heroProduct.horsepower} HP` : 'High Performance'}</span>
              <span className="size-1.5 rounded-full bg-[var(--shiva-gold-hover)]" />
              <span>{activeCategory?.label || 'Heavy Duty'}</span>
            </motion.div>

            <motion.div variants={rise} className={`mb-4 mt-3 max-w-[52ch] ${styles.featureDetails}`}>
              <p className={`line-clamp-3 type-lead text-white/80 ${styles.featureDescription}`}>{descText}</p>
              {hasLongDesc && (
                <button
                  type="button"
                  className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-[var(--shiva-gold-hover)] underline-offset-4 transition-colors duration-200 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-gold-hover)]"
                  onClick={() => setIsDescriptionModalOpen(true)}
                >
                  {t('home.featured.read_more')}
                </button>
              )}
            </motion.div>

            <motion.div variants={rise}>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link href={heroProduct ? `/products/${heroProduct.slug}` : '/products'} className={BTN_YELLOW}>
                  <span>
                    {heroProduct
                      ? t('home.featured.view_details')
                      : t('home.featured.browse_categories')}
                  </span>
                  <span className="grid size-9 place-items-center rounded-full bg-black text-white transition-transform duration-200 group-hover:translate-x-0.5 sm:size-11">
                    <IconArrowRight size={20} stroke={2} />
                  </span>
                </Link>
              </motion.div>
            </motion.div>
          </div>

          <motion.div
            variants={fromRight}
            className={`group relative flex w-full items-center justify-center ${styles.visual}`}
          >
            <AnimatePresence mode="sync" initial={false}>
              <motion.div
                key={heroProduct?.id || 'featured-image'}
                initial={reduce ? false : { opacity: 0, x: 24, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, x: -18, scale: 0.98 }}
                transition={{ duration: reduce ? 0 : 0.28, ease: EASE }}
                className="absolute inset-0 z-10 flex h-full w-full items-center justify-center"
              >
                <SafeImage
                  src={heroImageUrl}
                  alt={heroProduct?.title || 'No image'}
                  width={800}
                  height={600}
                  sizes="(min-width: 1024px) 55vw, (min-width: 640px) 90vw, 100vw"
                  className="h-full w-full object-contain object-center transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>

        {/* ================= RELATED PRODUCT CARDS ================= */}
        <FeaturedRelatedProducts
          key={activeCategory?.key || 'all'}
          products={relatedProducts}
          categoryLabel={activeCategory?.label}
        />

      </div>

      <FeaturedProductDescriptionModal
        open={isDescriptionModalOpen}
        title={heroProduct?.title || t('home.featured.product')}
        description={heroProduct?.descriptionIntro || t('home.featured.details_are_currently_unavailable_p_1')}
        reduceMotion={reduce}
        onClose={() => setIsDescriptionModalOpen(false)}
      />
    </section>
  );
}
