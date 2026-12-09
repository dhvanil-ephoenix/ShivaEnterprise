'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { IconArrowUpRight, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import { categoryPath, getCategoryAncestors, getCategoryProducts } from '@/lib/catalog-navigation';
import { getTransparentProductImageUrl } from '@/shared/utils/product-image';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { ProductBrandLine } from './product-brand-line';
import styles from './nav-mega-menu.module.css';

interface NavMegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NavMegaMenu({ isOpen, onClose }: NavMegaMenuProps) {
  const pathname = usePathname();
  const selectedCategory = useSearchParams().get('category');
  const catalog = useCatalog();
  const { locale, t } = useLanguage();
  const [activeSlug, setActiveSlug] = useState('');
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelPreview = () => clearTimeout(hoverTimer.current);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  const cardsRef = useRef<HTMLDivElement>(null);
  const number = new Intl.NumberFormat(locale === 'en' ? 'en-IN' : locale);
  const modelLabel = (count: number) => t(
    count === 1 ? 'nav.megaMenu.model_count_one' : 'nav.megaMenu.model_count',
    { count: number.format(count) },
  );

  const categories = useMemo(() => {
    if (!catalog.available) return [];
    const logos = new Map(catalog.brands.map(brand => [brand.id, brand.logoUrl]));
    return catalog.categories.filter(category => !category.parentId).map(category => {
      const products = getCategoryProducts(catalog, category.id);
      return {
        ...category,
        products,
        imageUrl: category.imageUrl || products.find(product => product.images.length)?.images[0].url,
        cards: products.map(product => ({
          id: product.id,
          title: product.title,
          href: `/products/${encodeURIComponent(product.slug)}`,
          imageUrl: product.images[0]?.url,
          brand: product.brand,
          logoUrl: product.brand && logos.get(product.brand.id),
        })),
      };
    });
  }, [catalog]);

  const currentProduct = catalog.products.find(product => pathname === `/products/${encodeURIComponent(product.slug)}`);
  const currentCategory = catalog.categories.find(category => category.slug === selectedCategory || category.id === selectedCategory) ||
    catalog.categories.find(category => category.id === currentProduct?.category?.id);
  const rootCategory = currentCategory && (getCategoryAncestors(catalog, currentCategory)[0] || currentCategory);
  const activeCategory = categories.find(category => category.slug === activeSlug) ||
    categories.find(category => category.id === rootCategory?.id) || categories[0];
  if (!isOpen || !activeCategory) return null;
  const cards = activeCategory.cards;
  const scrollCards = (direction: -1 | 1) => {
    const track = cardsRef.current;
    const firstCard = track?.querySelector<HTMLElement>('[data-slide-card]');
    if (!track || !firstCard) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 12;
    const step = firstCard.offsetWidth + gap;
    const maxScroll = track.scrollWidth - track.clientWidth;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const nextScroll = direction > 0
      ? track.scrollLeft >= maxScroll - 2 ? 0 : Math.min(maxScroll, track.scrollLeft + step)
      : track.scrollLeft <= 2 ? maxScroll : Math.max(0, track.scrollLeft - step);
    track.scrollTo({ left: nextScroll, behavior });
  };
  const visibleCards = Math.min(3, cards.length);

  return (
    <section className={styles.panel} aria-label={t('nav.megaMenu.products_mega_menu')} onClick={event => event.stopPropagation()}>
      <div className={styles.bridge} aria-hidden="true" />
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <span className={`${styles.eyebrow} shiva-eyebrow`}>{t('nav.megaMenu.browse_categories')}</span>
            <span className={styles.categoryTotal}>{number.format(categories.length)}</span>
          </div>
          <nav className={styles.categoryList} aria-label={t('nav.categories')} data-lenis-prevent="true">
            {categories.map(category => (
              <Link key={category.id} href={categoryPath(category.slug)} className={styles.category}
                data-active={category.id === activeCategory.id}
                onMouseEnter={() => {
                  cancelPreview();
                  if (category.id !== activeCategory.id) {
                    hoverTimer.current = setTimeout(() => setActiveSlug(category.slug), 110);
                  }
                }}
                onMouseLeave={cancelPreview}
                onFocus={() => { cancelPreview(); setActiveSlug(category.slug); }}
                onClick={onClose}>
                <span className={styles.thumbnail}>
                  <SafeImage
                    src={getTransparentProductImageUrl(category.imageUrl, { forceBackgroundRemoval: true, width: 112 })}
                    alt=""
                    width={48}
                    height={36}
                    className={styles.thumbnailImage}
                    fallbackVariant="thumbnail"
                  />
                </span>
                <span className={styles.categoryText}>
                  <span className={styles.categoryName}>{category.name}</span>
                  <span className={styles.categoryCount}>{modelLabel(category.products.length)}</span>
                </span>
                <IconChevronRight size={15} stroke={1.7} aria-hidden="true" className={styles.categoryArrow} />
              </Link>
            ))}
          </nav>
          <Link href="/products" className={styles.allCategories} onClick={onClose}>
            {t('nav.megaMenu.all_categories')}<IconArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>

        <div className={styles.main}>
          <div className={styles.heading}>
            <div className={styles.headingText}>
              <span className={`${styles.eyebrow} shiva-eyebrow`}>{t('nav.megaMenu.machinery_collection')}</span>
              <Link href={categoryPath(activeCategory.slug)} onClick={onClose} className={styles.titleLink}>
                <h2 className={styles.title}>{activeCategory.name}</h2>
              </Link>
            </div>
            <span className={styles.modelTotal}><span className={styles.dot} />{modelLabel(activeCategory.products.length)}</span>
          </div>
          <div ref={cardsRef} className={styles.cards} key={activeCategory.id} data-lenis-prevent="true">
            {cards.map((card, index) => (
              <Link key={card.id} href={card.href} onClick={onClose} className={styles.card} data-slide-card>
                <div className={styles.cardImage}>
                  <SafeImage
                    src={card.imageUrl}
                    alt=""
                    fill
                    priority={index === 0}
                    sizes="(max-width: 1360px) 320px, (max-width: 1800px) 440px, 480px"
                    className={styles.machineImage}
                  />
                </div>
                <div className={styles.cardDetails}>
                  <div className={styles.cardText}>
                    <h3 className={styles.cardTitle}>{card.title}</h3>
                    {card.brand && <ProductBrandLine name={card.brand.name} logoUrl={card.logoUrl} />}
                  </div>
                  <span className={styles.cardArrow}><IconArrowUpRight size={17} stroke={1.7} aria-hidden="true" /></span>
                </div>
              </Link>
            ))}
            {!cards.length && <p className={styles.empty}>{modelLabel(0)}</p>}
          </div>
        </div>
        <div className={styles.footer}>
          <span className={styles.previewCount}>
            {t('nav.megaMenu.model_preview', {
              shown: number.format(visibleCards), total: number.format(activeCategory.cards.length),
            })}
          </span>
          <div className={styles.footerActions}>
            {cards.length > visibleCards && (
              <div className={styles.sliderControls} role="group" aria-label={t('nav.megaMenu.slider_controls')}>
                <button type="button" className={styles.sliderButton} aria-label={t('nav.megaMenu.previous_items')}
                  onClick={() => scrollCards(-1)}>
                  <IconChevronLeft size={16} aria-hidden="true" />
                </button>
                <button type="button" className={styles.sliderButton} aria-label={t('nav.megaMenu.next_items')}
                  onClick={() => scrollCards(1)}>
                  <IconChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
            <Link href={categoryPath(activeCategory.slug)} onClick={onClose}
              className="group inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-3 rounded-full bg-[var(--shiva-gold)] pl-6 pr-2 text-sm font-semibold text-[var(--shiva-ink)] no-underline transition-colors duration-200 hover:bg-[var(--shiva-gold-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-gold-deep)]">
              <span>{t('nav.megaMenu.explore_category')}</span>
              <span className="grid size-9 place-items-center rounded-full bg-[var(--shiva-paper)] text-[var(--shiva-gold-deep)] transition-transform duration-200 group-hover:scale-105">
                <IconArrowUpRight size={18} aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default NavMegaMenu;
