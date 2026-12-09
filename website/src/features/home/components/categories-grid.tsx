'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { IconArrowLeft, IconArrowRight, IconArrowUpRight } from '@tabler/icons-react';
import { useCatalog } from '@/context/catalog-context';
import { useLanguage } from '@/context/language-context';
import { getCategoryCards } from '@/lib/catalog-navigation';
import { CatalogEmptyState } from '@/shared/components/common/catalog-empty-state';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import homeStyles from './home-theme.module.css';
import styles from './categories-grid.module.css';

function CategoryMedia({ src, eager }: { src?: string; eager: boolean }) {
  return (
    <div className={styles.cardMedia} aria-hidden="true">
      <div className={styles.noImageFallback}>
        <img
          src="/logo/shiva-enterprise-logo.png"
          alt=""
          width={240}
          height={101}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className={styles.fallbackLogo}
        />
      </div>
      {src && (
        <span className={styles.realMedia}>
          <SafeImage
            src={src}
            alt=""
            fill
            loading={eager ? 'eager' : 'lazy'}
            sizes="(min-width: 1100px) 360px, (min-width: 900px) 32vw, (min-width: 640px) 48vw, 94vw"
            className={styles.cardImage}
            fallbackVariant="card"
          />
        </span>
      )}
    </div>
  );
}

export function CategoriesGrid({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const catalog = useCatalog();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const targetLeftRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const seekingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState({ start: 0, end: 0, progress: 0, canGoBack: false, canGoForward: false });
  const categories = useMemo(() => getCategoryCards(catalog), [catalog]);
  const count = categories.length;
  const visibleCount = Math.max(1, position.end - position.start + 1);
  const hasMoreCards = position.canGoBack || position.canGoForward;
  const rangeLabel = t(visibleCount === 1 ? 'home.categories.category_range_single' : 'home.categories.category_range', {
    start: position.start, end: position.end, total: count,
  });

  function stopAnimation() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    targetLeftRef.current = null;
    seekingRef.current = false;
  }

  function animateTo(nextTarget: number, options?: { fromSlider?: boolean; durationMs?: number }) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const clamped = Math.min(maxScroll, Math.max(0, nextTarget));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      stopAnimation();
      viewport.scrollLeft = clamped;
      return;
    }

    targetLeftRef.current = clamped;
    seekingRef.current = Boolean(options?.fromSlider);

    if (options?.fromSlider) {
      if (rafRef.current !== null) return;
      let virtualLeft = viewport.scrollLeft;
      let lastTime = performance.now();
      const tickLerp = (now: number) => {
        const el = viewportRef.current;
        const target = targetLeftRef.current;
        if (!el || target === null) {
          rafRef.current = null;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const diff = target - virtualLeft;
        if (Math.abs(diff) <= 0.5) {
          el.scrollLeft = target;
          targetLeftRef.current = null;
          seekingRef.current = false;
          rafRef.current = null;
          return;
        }
        virtualLeft += diff * (1 - Math.exp(-15 * dt));
        el.scrollLeft = virtualLeft;
        rafRef.current = requestAnimationFrame(tickLerp);
      };
      rafRef.current = requestAnimationFrame(tickLerp);
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const startLeft = viewport.scrollLeft;
    const distance = clamped - startLeft;
    if (Math.abs(distance) <= 0.5) {
      viewport.scrollLeft = clamped;
      targetLeftRef.current = null;
      return;
    }
    const duration = options?.durationMs ?? 560;
    const startTime = performance.now();
    const tickEase = (now: number) => {
      const el = viewportRef.current;
      if (!el || targetLeftRef.current === null) {
        rafRef.current = null;
        return;
      }
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.scrollLeft = startLeft + distance * eased;
      if (progress >= 1) {
        el.scrollLeft = clamped;
        targetLeftRef.current = null;
        seekingRef.current = false;
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tickEase);
    };
    rafRef.current = requestAnimationFrame(tickEase);
  }

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    let step = 1;
    let visible = 1;
    let maxScroll = 0;

    const syncPosition = () => {
      const left = viewport.scrollLeft;
      const start = Math.min(count, Math.max(1, Math.round(left / step) + 1));
      const end = Math.min(count, start + visible - 1);
      const canGoBack = left > 2;
      const canGoForward = left < maxScroll - 2;
      const measuredProgress = maxScroll > 0 ? Math.round((left / maxScroll) * 1000) : 0;
      setPosition(previous => {
        const nextProgress = seekingRef.current ? previous.progress : measuredProgress;
        return previous.start === start && previous.end === end
          && previous.progress === nextProgress
          && previous.canGoBack === canGoBack && previous.canGoForward === canGoForward
          ? previous
          : { start, end, progress: nextProgress, canGoBack, canGoForward };
      });
    };

    const measure = () => {
      const width = track.firstElementChild?.getBoundingClientRect().width || viewport.clientWidth;
      const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
      step = Math.max(1, width + gap);
      visible = Math.max(1, Math.round((viewport.clientWidth + gap) / step));
      maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      syncPosition();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(track);
    viewport.addEventListener('scroll', syncPosition, { passive: true });

    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', syncPosition);
      stopAnimation();
      dragCleanupRef.current?.();
    };
  }, [count]);

  function browse(direction: -1 | 1) {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    const baseLeft = targetLeftRef.current ?? viewport.scrollLeft;
    animateTo(baseLeft + (viewport.clientWidth + gap) * direction);
  }

  function seek(progress: number) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    if (maxScroll <= 0) return;
    const clampedProgress = Math.min(1000, Math.max(0, Math.round(progress)));
    setPosition(previous => (previous.progress === clampedProgress ? previous : { ...previous, progress: clampedProgress }));
    animateTo((clampedProgress / 1000) * maxScroll, { fromSlider: true });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport || viewport.scrollWidth <= viewport.clientWidth) return;

    dragCleanupRef.current?.();
    stopAnimation();
    suppressClickRef.current = false;

    const startX = event.clientX;
    const startLeft = viewport.scrollLeft;
    let lastX = startX;
    let lastTime = performance.now();
    let velocity = 0;
    let activeDrag = false;

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      if (!activeDrag) {
        if (Math.abs(dx) < 5) return;
        activeDrag = true;
        suppressClickRef.current = true;
        setDragging(true);
      }
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      const instantVelocity = (moveEvent.clientX - lastX) / dt;
      velocity = velocity * 0.65 + instantVelocity * 0.35;
      lastX = moveEvent.clientX;
      lastTime = now;
      viewport.scrollLeft = startLeft - dx;
    };

    const onUp = () => {
      cleanup();
      if (activeDrag) {
        setDragging(false);
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce && Math.abs(velocity) > 0.08) {
          animateTo(viewport.scrollLeft - velocity * 260);
        }
        requestAnimationFrame(() => {
          suppressClickRef.current = false;
        });
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragCleanupRef.current = null;
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  }

  return (
    <div className={`${homeStyles.layout} ${styles.catalog}`}>
      <section id="categories" aria-labelledby="catalog-title" aria-describedby="catalog-description" className={styles.section}>
        <div className="site-container-wide">
          <header className={styles.header}>
            <div className={styles.headerCopy}>
              <p className={`shiva-eyebrow ${styles.eyebrow}`}>{t('home.categories.machinery_catalog')}</p>
              <h2 id="catalog-title" className={styles.title}>{t('home.categories.machinery_categories')}</h2>
              <p id="catalog-description" className={styles.subtitle}>{t('home.categories.wide_selection_desc')}</p>
            </div>
            <Link href="/products" className={styles.viewAllLink}>
              <span>{t('home.categories.view_all_items')}</span>
              <span className={styles.viewAllIcon} aria-hidden="true">
                <IconArrowUpRight size={16} stroke={2} />
              </span>
            </Link>
          </header>

          {count === 0 ? (
            <CatalogEmptyState available={catalog.available} compact />
          ) : (
            <div
              ref={viewportRef}
              id="home-category-cards"
              className={styles.trackViewport}
              data-dragging={dragging ? 'true' : undefined}
              data-lenis-prevent-horizontal
              onPointerDown={handlePointerDown}
              onClickCapture={handleClickCapture}
              onWheel={event => {
                if (Math.abs(event.deltaX) > 0) stopAnimation();
              }}
              onTouchStart={stopAnimation}
              onDragStart={event => event.preventDefault()}
            >
              <ul
                ref={trackRef}
                className={styles.track}
                role="list"
                data-count={count}
                style={{ '--track-count': count } as CSSProperties}
              >
                {categories.map((category, index) => {
                  const imageUrl = category.imageUrl
                    || category.products.flatMap(product => product.images).find(image => image.url?.trim())?.url;

                  return (
                    <li key={category.id} className={styles.trackItem}>
                      <Link href={category.href} className={styles.card}>
                        <div className={styles.surface}>
                          <CategoryMedia key={imageUrl ?? 'no-image'} src={imageUrl} eager={index < 6} />
                          <div className={styles.cardBody}>
                            <h3 className={styles.cardTitle} title={category.name}>{category.name}</h3>
                          </div>
                        </div>
                          <span className={styles.cardArrow} aria-hidden="true">
                            <IconArrowUpRight size={16} stroke={2} />
                          </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {hasMoreCards && (
            <div role="group" aria-label={t('nav.megaMenu.slider_controls')} className={styles.controls}>
              <input
                type="range"
                className={styles.slider}
                min={0}
                max={1000}
                step={1}
                value={position.progress}
                aria-label={t('home.categories.category_position')}
                aria-valuetext={rangeLabel}
                aria-controls="home-category-cards"
                onChange={event => seek(event.currentTarget.valueAsNumber)}
                style={{ '--thumb-width': `${visibleCount / count * 100}%` } as CSSProperties}
              />
              <div className={styles.navButtons}>
                <button type="button" disabled={!position.canGoBack} aria-controls="home-category-cards" aria-label={t('nav.megaMenu.previous_items')} onClick={() => browse(-1)}>
                  <IconArrowLeft size={19} stroke={1.9} aria-hidden />
                </button>
                <button type="button" disabled={!position.canGoForward} aria-controls="home-category-cards" aria-label={t('nav.megaMenu.next_items')} onClick={() => browse(1)}>
                  <IconArrowRight size={19} stroke={1.9} aria-hidden />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      {children}
    </div>
  );
}
