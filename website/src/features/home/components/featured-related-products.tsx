'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { IconArrowRight } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { getTransparentProductImageUrl } from '@/shared/utils/product-image';
import type { DetailedProduct } from '@/types/machinery';
import styles from './featured-related-products.module.css';

interface FeaturedRelatedProductsProps {
  products: DetailedProduct[];
  categoryLabel?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const cardStack: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const cardItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

export function FeaturedRelatedProducts({ products, categoryLabel }: FeaturedRelatedProductsProps) {
  const { t } = useLanguage();
  const reduce = !!useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    startIndex: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    trackRef.current?.scrollTo({ left: 0, behavior: 'instant' });
  }, [products.length]);

  const updateActiveIndex = () => {
    const track = trackRef.current;
    const firstItem = track?.querySelector<HTMLElement>('[data-related-product]');
    if (!track || !firstItem) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = firstItem.getBoundingClientRect().width + gap;
    if (!step) return;
    const index = Math.max(0, Math.min(products.length - 1, Math.round(track.scrollLeft / step)));
    setActiveIndex((previous) => previous === index ? previous : index);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Preserve native momentum scrolling on touch devices and wider layouts.
    if (event.pointerType === 'touch' || window.matchMedia('(min-width: 40rem)').matches || !event.isPrimary) return;
    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      startIndex: activeIndex,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - gesture.startX;
    if (!gesture.moved && Math.abs(deltaX) < 8) return;
    gesture.moved = true;
    setIsDragging(true);
    event.currentTarget.scrollLeft = gesture.startScrollLeft - deltaX;
  };

  const finishPointer = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    gestureRef.current = null;
    setIsDragging(false);
    if (!gesture || gesture.pointerId !== event.pointerId || !gesture.moved) return;

    const track = trackRef.current;
    const firstItem = track?.querySelector<HTMLElement>('[data-related-product]');
    if (!track || !firstItem) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = firstItem.getBoundingClientRect().width + gap;
    if (!step) return;

    const deltaX = event.clientX - gesture.startX;
    const nearest = Math.round(track.scrollLeft / step);
    const next = Math.max(0, Math.min(
      products.length - 1,
      Math.abs(deltaX) > 24
        ? deltaX < 0 ? Math.max(nearest, gesture.startIndex + 1) : Math.min(nearest, gesture.startIndex - 1)
        : nearest,
    ));
    track.scrollTo({ left: next * step, behavior: reduce ? 'instant' : 'smooth' });
    setActiveIndex(next);
    suppressClickRef.current = true;
    window.setTimeout(() => { suppressClickRef.current = false; }, 0);
  };

  const cancelPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (gestureRef.current?.pointerId === event.pointerId) gestureRef.current = null;
    setIsDragging(false);
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  };

  if (products.length === 0) return null;

  return (
    <>
      <motion.div
        variants={cardStack}
        initial={reduce ? 'show' : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        className={styles.products}
        ref={trackRef}
        data-dragging={isDragging || undefined}
        onScroll={updateActiveIndex}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={cancelPointer}
        onClickCapture={handleClickCapture}
        aria-label={t('home.featured.more_machinery_aria')}
      >
        {products.map((product, index) => (
          <motion.div key={product.id} variants={cardItem} className={styles.productItem} data-related-product>
            <Link href={`/products/${product.slug}`} className={styles.productLink}>
              <span className={styles.productIndex}>{String(index + 2).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1">
                <span className={styles.productTitle}>{product.title}</span>
                {(product.variant || product.series?.name) && (
                  <span className={styles.productModel}>{product.variant || product.series?.name}</span>
                )}
                <span className={`description-copy ${styles.productDescription}`}>{product.descriptionIntro || categoryLabel}</span>
              </span>
              <span className={styles.productThumb} aria-hidden="true">
                <SafeImage
                  src={getTransparentProductImageUrl(product.images[0]?.url, { forceBackgroundRemoval: true, width: 180 })}
                  alt=""
                  fill
                  sizes="100px"
                  className="object-contain"
                />
              </span>
              <span className={styles.productArrow} aria-hidden="true">
                <IconArrowRight size={18} stroke={2} />
              </span>
            </Link>
          </motion.div>
        ))}
      </motion.div>

      {products.length > 1 && (
        <div className={styles.productsHint} aria-live="polite">
          <span>
            {activeIndex < products.length - 1
              ? t('home.featured.swipe_more', { count: products.length - activeIndex - 1 })
              : t('home.featured.last_product')}
          </span>
          <span className={styles.productsProgress} aria-hidden="true">
            {products.map((product, index) => (
              <span key={product.id} className={index === activeIndex ? styles.productsProgressActive : undefined} />
            ))}
          </span>
          {activeIndex < products.length - 1 && (
            <IconArrowRight className={styles.productsHintArrow} size={16} stroke={2} aria-hidden="true" />
          )}
        </div>
      )}
    </>
  );
}
