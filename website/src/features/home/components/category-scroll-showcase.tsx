'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  IconArrowLeft,
  IconArrowRight,
} from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { useCatalog } from '@/context/catalog-context';
import { useLenis } from 'lenis/react';
import { categoryPath } from '@/lib/catalog-navigation';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import type { Category, CategoryWithCount } from '@/types/machinery';

export interface CategoryScrollShowcaseProps {
  categories?: (Category | CategoryWithCount)[];
}

interface ProcessedCategory {
  id: string;
  name: string;
  slug: string;
  href: string;
  imageUrl: string | null;
  subTitle: string;
  group: string;
  modelsCount: string;
  powerRange: string;
  topBrands: string;
  exportGrade: string;
  description: string;
}

export function CategoryScrollShowcase({ categories: propCategories }: CategoryScrollShowcaseProps) {
  const { t } = useLanguage();
  const catalog = useCatalog();
  const lenis = useLenis();

  const runwayRef = useRef<HTMLDivElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);

  const rawCategories = useMemo(() => {
    const source: (Category | CategoryWithCount)[] = propCategories ?? catalog.categories;
    return source.filter((category) => !('parentId' in category) || !category.parentId);
  }, [propCategories, catalog.categories]);

  const processedCategories: ProcessedCategory[] = useMemo(() => {
    const products = catalog.products || [];

    return rawCategories.map((cat) => {
      const isAgriculture = /agri|farm|tractor|harvest|tiller|implement|rice|transplant|cultivat|seed|plough|plow/i.test(
        `${cat.name} ${cat.slug}`
      );

      const catProducts = products.filter(
        (p) => p.category?.id === cat.id || p.category?.slug === cat.slug
      );

      const productCount =
        ('productCount' in cat && typeof cat.productCount === 'number' && cat.productCount > 0)
          ? cat.productCount
          : catProducts.length > 0
          ? catProducts.length
          : 1;

      // Extract horsepower range if present in products
      const hps = catProducts
        .map((p) => {
          if (!p.horsepower) return null;
          const match = p.horsepower.match(/\d+(\.\d+)?/);
          return match ? parseFloat(match[0]) : null;
        })
        .filter((val): val is number => val !== null && !isNaN(val));

      let powerRange = 'Heavy Duty Engine';
      if (hps.length >= 2) {
        const minHp = Math.min(...hps);
        const maxHp = Math.max(...hps);
        powerRange = minHp === maxHp ? `${minHp} HP` : `${minHp} - ${maxHp} HP`;
      } else if (hps.length === 1) {
        powerRange = `${hps[0]} HP`;
      } else if (catProducts[0]?.horsepower) {
        powerRange = catProducts[0].horsepower;
      } else {
        powerRange = isAgriculture ? '45 - 90 HP' : '75 - 120 HP';
      }

      // Top brands
      const brandSet = new Set<string>();
      catProducts.forEach((p) => {
        if (p.brand?.name) brandSet.add(p.brand.name);
      });
      const brandArray = Array.from(brandSet);
      const topBrands = brandArray.length > 0
        ? brandArray.slice(0, 3).join(', ')
        : 'CAT, JCB, CASE';

      // Dynamic sub title / category group
      const subTitle = isAgriculture
        ? t('categories.groups.agriculture')
        : t('categories.groups.construction');

      const group = isAgriculture
        ? t('categories.groups.agriculture')
        : t('categories.groups.construction');

      // Description
      const prodWithDesc = catProducts.find((p) => p.descriptionIntro && p.descriptionIntro.trim().length > 10);
      const description = prodWithDesc?.descriptionIntro
        ? prodWithDesc.descriptionIntro.slice(0, 160) + (prodWithDesc.descriptionIntro.length > 160 ? '...' : '')
        : isAgriculture
        ? t('categories.subtitle')
        : t('home.categories.wide_selection_desc');

      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        href: categoryPath(cat.slug),
        imageUrl: cat.imageUrl?.trim() || null,
        subTitle,
        group,
        modelsCount: `${productCount} ${t('common.models')}`,
        powerRange,
        topBrands,
        exportGrade: t('home.category_showcase.certified_grade'),
        description,
      };
    });
  }, [rawCategories, catalog.products, t]);

  const count = processedCategories.length;
  const [progress, setProgress] = useState(0);

  // Measure scroll through the runway
  const updateScroll = useCallback(() => {
    const runway = runwayRef.current;
    if (!runway || count <= 1) return;
    const rect = runway.getBoundingClientRect();
    const runwayHeight = runway.offsetHeight;
    const windowH = window.innerHeight;
    const travel = runwayHeight - windowH;
    if (travel <= 0) return;
    const scrolled = -rect.top;
    const p = Math.max(0, Math.min(1, scrolled / travel));
    setProgress(p);
  }, [count]);

  useEffect(() => {
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [updateScroll]);

  useEffect(() => {
    if (!lenis) return;
    lenis.on('scroll', updateScroll);
    return () => {
      lenis.off('scroll', updateScroll);
    };
  }, [lenis, updateScroll]);

  // Derived animation values
  const floatIndex = count > 1 ? progress * (count - 1) : 0;
  const activeIndex = Math.min(Math.max(0, count - 1), Math.floor(floatIndex));
  const fraction = count > 1 ? floatIndex - activeIndex : 0;

  // The displayed text transitions around the halfway mark
  const textDisplayIndex = fraction < 0.5 ? activeIndex : Math.min(count - 1, activeIndex + 1);
  const currentCategory = processedCategories[textDisplayIndex] || processedCategories[0];
  const highlightedCategoryIndex = Math.min(count - 1, Math.round(floatIndex));

  // Auto scroll active tab into view in horizontal tabs strip
  useEffect(() => {
    const container = tabsScrollRef.current;
    if (!container) return;
    const activeTab = container.querySelector<HTMLElement>(`[data-tab-idx="${highlightedCategoryIndex}"]`);
    if (activeTab) {
      const tabLeft = activeTab.offsetLeft;
      const tabWidth = activeTab.offsetWidth;
      const containerWidth = container.clientWidth;
      container.scrollTo({
        left: tabLeft - containerWidth / 2 + tabWidth / 2,
        behavior: 'smooth',
      });
    }
  }, [highlightedCategoryIndex]);

  // Jump/smooth scroll to a specific category
  const scrollToCategory = useCallback((targetIndex: number) => {
    const runway = runwayRef.current;
    if (!runway || count <= 1) return;
    const runwayTop = window.scrollY + runway.getBoundingClientRect().top;
    const travel = runway.offsetHeight - window.innerHeight;
    const targetScroll = runwayTop + (targetIndex / (count - 1)) * travel;
    if (lenis) {
      lenis.scrollTo(targetScroll, { duration: 0.75, force: true });
    } else {
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    }
  }, [count, lenis]);

  if (!count) {
    return (
      <section id="categories" className="py-12 px-6 text-center">
        <p role="status" className="text-neutral-500 text-sm">
          {t('home.featured.details_are_currently_unavailable_p')}
        </p>
        <div className="mt-4 flex justify-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-800 hover:text-black border-b border-current pb-0.5"
          >
            <span>{t('home.category_showcase.view_all')}</span>
            <IconArrowRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div
      ref={runwayRef}
      id="categories"
      className="relative w-full"
      style={{
        height: count > 1 ? `calc(100vh + ${(count - 1) * 85}vh)` : 'auto',
      }}
    >
      <div className="sticky top-0 h-screen h-[100svh] w-full bg-[#f4f3ee] flex flex-col justify-between overflow-hidden px-4 sm:px-8 md:px-12 lg:px-16 pt-20 md:pt-24 pb-6 z-10">
        <div className="w-full max-w-[1360px] mx-auto flex flex-col h-full justify-between">
          {/* ===================== Top Header ===================== */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 sm:pb-4 border-b border-black/[0.08]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-block w-2 h-2 rounded-full bg-[#d03b29] animate-pulse" />
                <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-neutral-500">
                  {t('home.category_showcase.eyebrow')}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight text-[#171b15] leading-[1.06]">
                {t('home.category_showcase.title_line1')}
                <br />
                <span>{t('home.category_showcase.title_line2')}</span>
              </h2>
            </div>

            <p className="description-copy text-xs sm:text-sm md:text-base text-neutral-600 max-w-md leading-relaxed hidden sm:block">
              {t('home.category_showcase.subtitle')}
            </p>
          </div>

          {/* ===================== Horizontal Category Tabs Strip ===================== */}
          <div
            ref={tabsScrollRef}
            className="w-full overflow-x-auto py-2.5 flex items-center gap-2 select-none border-b border-black/[0.06]"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {processedCategories.map((cat, idx) => {
              const isActive = idx === highlightedCategoryIndex;
              const stepNumber = String(idx + 1).padStart(2, '0');
              return (
                <button
                  type="button"
                  key={cat.id}
                  data-tab-idx={idx}
                  onClick={() => scrollToCategory(idx)}
                  className={`group inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#171b15] text-white shadow-md scale-[1.02]'
                      : 'bg-white/80 hover:bg-white text-neutral-700 hover:text-black border border-black/5'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      isActive ? 'text-[#f5cf73]' : 'text-neutral-400 group-hover:text-neutral-700'
                    }`}
                  >
                    {stepNumber}
                  </span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* ===================== Main Interactive Showcase ===================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center flex-1 my-auto py-3 md:py-5">
            {/* Left Column: Big Step Number, Details & Specs */}
            <div className="lg:col-span-5 flex flex-col justify-center min-h-[300px] relative">
              <AnimatePresence mode="wait">
                {currentCategory && (
                  <motion.div
                    key={currentCategory.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col relative z-10"
                  >
                    {/* Big Prominent Number Step: 01, 02, 03... */}
                    <div className="flex items-center gap-3.5 mb-2 sm:mb-3">
                      <span className="font-mono text-4xl sm:text-5xl md:text-6xl font-black text-[#d03b29] tracking-tight tabular-nums leading-none">
                        {String(highlightedCategoryIndex + 1).padStart(2, '0')}
                      </span>
                      <div className="h-8 w-px bg-neutral-300/80" />
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                          {t('home.category_showcase.category_step', {
                            current: String(highlightedCategoryIndex + 1).padStart(2, '0'),
                            total: String(count).padStart(2, '0'),
                          })}
                        </div>
                        <div className="text-xs font-bold text-neutral-700">
                          {currentCategory.group}
                        </div>
                      </div>
                    </div>

                    {/* Category Title */}
                    <h3 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#171b15] leading-[1.06]">
                      {currentCategory.name}
                    </h3>

                    {/* Badge */}
                    <div className="mt-2.5">
                      <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-black/[0.06] text-neutral-700 tracking-wide">
                        {currentCategory.subTitle}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="description-copy text-neutral-600 text-sm md:text-[15px] leading-relaxed mt-3 max-w-md line-clamp-3">
                      {currentCategory.description}
                    </p>

                    {/* Specs 2x2 Grid */}
                    <div className="border-t border-b border-neutral-300/80 py-3.5 my-4 sm:my-5 grid grid-cols-2 gap-y-3.5 gap-x-6 max-w-md">
                      <div>
                        <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                          {t('home.category_showcase.power_range')}
                        </div>
                        <div className="text-sm sm:text-base md:text-lg font-bold text-[#171b15] mt-0.5">
                          {currentCategory.powerRange}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                          {t('home.category_showcase.models_available')}
                        </div>
                        <div className="text-sm sm:text-base md:text-lg font-bold text-[#171b15] mt-0.5">
                          {currentCategory.modelsCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                          {t('home.category_showcase.top_brands')}
                        </div>
                        <div className="text-sm sm:text-base md:text-lg font-bold text-[#171b15] mt-0.5 truncate">
                          {currentCategory.topBrands}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                          {t('home.category_showcase.export_grade')}
                        </div>
                        <div className="text-sm sm:text-base md:text-lg font-bold text-[#171b15] mt-0.5">
                          {currentCategory.exportGrade}
                        </div>
                      </div>
                    </div>

                    {/* Action Button & Prev/Next Arrows */}
                    <div className="flex items-center gap-3">
                      <Link
                        href={currentCategory.href}
                        className="inline-flex items-center gap-3.5 bg-[#171b15] hover:bg-black text-white pl-6 pr-2 py-2 rounded-full font-semibold text-sm tracking-wide shadow-md transition-all group"
                      >
                        <span>{t('home.category_showcase.explore_btn', { name: currentCategory.name })}</span>
                        <span className="w-8 h-8 rounded-full bg-[#d03b29] flex items-center justify-center text-white transition-transform duration-200 group-hover:translate-x-1 shrink-0">
                          <IconArrowRight size={16} stroke={2.5} />
                        </span>
                      </Link>

                      {/* Quick Next/Prev Controls */}
                      <div className="inline-flex items-center gap-1.5 ml-2">
                        <button
                          type="button"
                          aria-label={t('home.category_showcase.prev_category')}
                          disabled={highlightedCategoryIndex === 0}
                          onClick={() => scrollToCategory(Math.max(0, highlightedCategoryIndex - 1))}
                          className="w-10 h-10 rounded-full border border-black/10 bg-white/80 hover:bg-white text-[#171b15] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-sm cursor-pointer"
                        >
                          <IconArrowLeft size={16} stroke={2} />
                        </button>
                        <button
                          type="button"
                          aria-label={t('home.category_showcase.next_category')}
                          disabled={highlightedCategoryIndex === count - 1}
                          onClick={() => scrollToCategory(Math.min(count - 1, highlightedCategoryIndex + 1))}
                          className="w-10 h-10 rounded-full border border-black/10 bg-white/80 hover:bg-white text-[#171b15] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-sm cursor-pointer"
                        >
                          <IconArrowRight size={16} stroke={2} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Column: Full Unblocked Visual Stage */}
            <div className="lg:col-span-7 relative w-full aspect-[4/3] sm:aspect-[16/11] rounded-[24px] sm:rounded-[32px] md:rounded-[40px] overflow-hidden bg-[#e8e7e2] shadow-xl border border-black/5 flex items-center justify-center">
              {/* Card Stack */}
              {processedCategories.map((cat, idx) => {
                let isVisible = false;
                let transform = 'translateX(100%)';
                let zIndex = 1;
                let shadow = 'none';

                if (idx < activeIndex) {
                  isVisible = idx === activeIndex - 1;
                  transform = 'translateX(0%)';
                  zIndex = 2;
                } else if (idx === activeIndex) {
                  isVisible = true;
                  transform = 'translateX(0%)';
                  zIndex = 10;
                } else if (idx === activeIndex + 1) {
                  isVisible = true;
                  transform = `translateX(${(1 - fraction) * 100}%)`;
                  zIndex = 20;
                  shadow = '-16px 0 40px rgba(0, 0, 0, 0.22)';
                }

                if (!isVisible) return null;

                const stepNumber = String(idx + 1).padStart(2, '0');

                return (
                  <div
                    key={cat.id}
                    className="absolute inset-0 w-full h-full bg-[#e8e7e2] flex items-center justify-center rounded-[24px] sm:rounded-[32px] md:rounded-[40px] overflow-hidden will-change-transform"
                    style={{
                      transform,
                      zIndex,
                      boxShadow: shadow,
                    }}
                  >
                    {/* Top-Right Badge: Category Step */}
                    <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/70 shadow-sm pointer-events-none flex items-center gap-2">
                      <span className="font-mono text-xs font-black text-[#d03b29]">{stepNumber}</span>
                      <span className="text-[11px] font-bold text-neutral-700">{cat.name}</span>
                    </div>

                    {/* Machine Photo (Full card width/height without any blocking overlays) */}
                    <div className="relative w-[90%] h-[80%] max-h-[480px] flex items-center justify-center">
                      <SafeImage
                        src={cat.imageUrl}
                        alt={cat.name}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 1024px) 95vw, 60vw"
                        className="object-contain p-4 sm:p-6 md:p-8 transition-transform duration-500 drop-shadow-lg"
                      />
                    </div>

                    {/* Bottom-Left Quote / Price Tag Badge */}
                    <div className="absolute bottom-0 left-0 z-30 bg-white/90 backdrop-blur-md px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-tr-2xl sm:rounded-tr-3xl border-t border-r border-white/70 shadow-sm pointer-events-none">
                      <div className="text-base sm:text-xl md:text-2xl font-black text-[#171b15] tracking-tight leading-none">
                        {t('home.category_showcase.quote_badge_title')}
                      </div>
                      <div className="text-[10px] sm:text-xs text-neutral-500 font-medium mt-1">
                        {t('home.category_showcase.quote_badge_sub')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ===================== Bottom Counter & Progress Bar ===================== */}
          <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between text-xs text-neutral-500">
            {/* Segmented Progress Track */}
            <div className="flex items-center gap-1.5 flex-1 max-w-md mr-4">
              {processedCategories.map((_, idx) => {
                const isPassed = idx <= highlightedCategoryIndex;
                const isCurrent = idx === highlightedCategoryIndex;
                return (
                  <button
                    type="button"
                    key={idx}
                    aria-label={`Jump to category ${idx + 1}`}
                    onClick={() => scrollToCategory(idx)}
                    className="h-1.5 flex-1 rounded-full transition-all duration-300 cursor-pointer"
                    style={{
                      backgroundColor: isCurrent ? '#d03b29' : isPassed ? '#171b15' : 'rgba(0,0,0,0.12)',
                    }}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="flex items-center gap-1 font-mono font-bold text-[#171b15]">
                <span>{String(highlightedCategoryIndex + 1).padStart(2, '0')}</span>
                <span className="text-neutral-400">/</span>
                <span className="text-neutral-400">{String(count).padStart(2, '0')}</span>
              </div>
              <Link
                href="/products"
                className="font-semibold text-neutral-700 hover:text-black flex items-center gap-1 transition-colors"
              >
                <span>{t('home.category_showcase.view_all')}</span>
                <IconArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CategoryScrollShowcase;
