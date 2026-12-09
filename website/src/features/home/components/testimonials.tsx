'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { IconArrowLeft, IconArrowRight, IconStarFilled, IconX } from '@tabler/icons-react';
import { isAllowedImageUrl } from '@/config/media';
import { useLanguage } from '@/context/language-context';
import { useLiveContent } from '@/shared/hooks/use-live-content';
import type { Testimonial } from '../lib/testimonials';
import styles from './testimonials.module.css';

type Slot = '-2' | '-1' | '0' | '1' | '2' | 'hidden';

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => Array.from(word)[0])
    .join('')
    .toUpperCase();
}

function resolveSlot(index: number, activeIndex: number, count: number): Slot {
  if (count <= 1) return index === activeIndex ? '0' : 'hidden';
  if (count === 2) return index === activeIndex ? '0' : '1';

  let diff = index - activeIndex;
  if (diff > count / 2) diff -= count;
  if (diff < -count / 2) diff += count;

  if (diff >= -2 && diff <= 2) return String(diff) as Slot;
  return 'hidden';
}

function Portrait({ name, src }: { name: string; src?: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <span className={styles.avatar} aria-hidden="true">
      {getInitials(name)}
      {src && src !== failedSrc && isAllowedImageUrl(src) && (
        <Image src={src} alt="" fill sizes="(max-width: 1033px) 62px, (max-width: 1533px) 6vw, 92px"
          onError={() => setFailedSrc(src)} />
      )}
    </span>
  );
}

export function Testimonials({ initial }: { initial: Testimonial[] }) {
  const { t } = useLanguage();
  const reviews = useLiveContent('/api/testimonials', initial);
  const previousReviews = useRef(reviews);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openedReview, setOpenedReview] = useState<Testimonial | null>(null);
  const [hasFocus, setHasFocus] = useState(false);
  const section = useRef<HTMLElement>(null);
  const touchStartX = useRef<number | null>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const count = reviews.length;
  useEffect(() => {
    const previous = previousReviews.current;
    if (previous === reviews) return;
    previousReviews.current = reviews;

    const byId = new Map(previous.map(review => [review.id, review]));
    const changedIndex = reviews.findLastIndex(review => {
      const oldReview = byId.get(review.id);
      return !oldReview || review.name !== oldReview.name || review.location !== oldReview.location
        || review.description !== oldReview.description || review.rating !== oldReview.rating
        || review.imageUrl !== oldReview.imageUrl;
    });
    if (changedIndex >= 0) setActiveIndex(changedIndex);
  }, [reviews]);

  useEffect(() => {
    const element = section.current;
    if (!element || count <= 1) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    }, { threshold: .3 });
    observer.observe(element);

    const timer = window.setInterval(() => {
      if (reducedMotion.matches || openedReview || !inView || document.hidden
        || element.matches(':hover, :focus-within')) return;
      setActiveIndex(index => (index + 1) % count);
    }, 3_000);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [reviews, count, openedReview, activeIndex]);

  if (count === 0) return null;

  const safeActive = ((activeIndex % count) + count) % count;
  const activeReview = reviews[safeActive];
  const dialogReview = openedReview ? reviews.find(review => review.id === openedReview.id) ?? openedReview : activeReview;
  const rating = (reviews.reduce((sum, review) => sum + review.rating, 0) / count).toFixed(1);

  const step = (delta: -1 | 1) => {
    if (count <= 1) return;
    setActiveIndex(prev => ((prev + delta) % count + count) % count);
  };

  function openReview() {
    setOpenedReview(activeReview);
    dialog.current?.showModal();
  }

  return (
    <section ref={section} id="reviews" className={styles.section} aria-labelledby="reviews-title"
      onFocus={() => setHasFocus(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false); }}>
      <div className="site-container-wide">
        <header className={styles.header}>
          <h2 id="reviews-title">{t('home.reviews.dynamic_title', { rating })}</h2>
          <p>{t('home.reviews.dynamic_subtitle')}</p>
        </header>

        <div
          className={styles.stage}
          onTouchStart={(event) => {
            touchStartX.current = event.changedTouches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return;
            const endX = event.changedTouches[0]?.clientX;
            if (typeof endX === 'number') {
              const delta = endX - touchStartX.current;
              if (Math.abs(delta) > 42) step(delta < 0 ? 1 : -1);
            }
            touchStartX.current = null;
          }}
          onTouchCancel={() => { touchStartX.current = null; }}
        >
          {reviews.map((review, index) => {
            const slot = resolveSlot(index, safeActive, count);
            const isCenter = slot === '0';
            const adjacent = slot === '-1' || slot === '1';

            return (
              <div key={review.id} className={styles.cardWrap} data-slot={slot}>
                <article className={styles.card} aria-hidden={!isCenter || undefined}>
                  <Portrait name={review.name} src={review.imageUrl} />
                  <div className={styles.stars} role="img" aria-label={t('home.reviews.rating_label', { rating: review.rating })}>
                    {Array.from({ length: 5 }, (_, star) => (
                      <IconStarFilled key={star} data-filled={star < review.rating || undefined} aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className={styles.quote}><p>{review.description}</p></blockquote>
                  <footer className={styles.author}>
                    <span className={styles.authorName}>{review.name}</span>
                    {review.location && <span className={styles.authorLocation}>{review.location}</span>}
                  </footer>
                </article>
                {adjacent && <button type="button" className={styles.sideButton}
                  aria-label={t('home.reviews.select_review', { name: review.name })}
                  onClick={() => {
                    setActiveIndex(index);
                    moreButton.current?.focus({ preventScroll: true });
                  }} />}
              </div>
            );
          })}
        </div>

        <div className={styles.controls} role="group" aria-label={t('home.reviews.controls')}>
          <button ref={moreButton} type="button" className={styles.seeMore} aria-haspopup="dialog" onClick={openReview}>
            {t('home.reviews.see_more')}
          </button>
          {count > 1 && (
            <div className={styles.pager}>
              <button type="button" className={styles.navButton} aria-label={t('nav.megaMenu.previous_items')} onClick={() => step(-1)}>
                <IconArrowLeft size={20} aria-hidden="true" />
              </button>
              <button type="button" className={styles.navButton} aria-label={t('nav.megaMenu.next_items')} onClick={() => step(1)}>
                <IconArrowRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <p className="sr-only" aria-live={hasFocus ? 'polite' : 'off'}>{activeReview.name}</p>
        <dialog ref={dialog} className={styles.dialog} aria-labelledby="testimonial-dialog-title" onClose={() => setOpenedReview(null)}>
          <header className={styles.dialogHeader}>
            <div>
              <h3 id="testimonial-dialog-title">{dialogReview.name}</h3>
              <p>{dialogReview.location}</p>
            </div>
            <button type="button" aria-label={t('home.reviews.close_review')} onClick={() => dialog.current?.close()}>
              <IconX size={20} aria-hidden="true" />
            </button>
          </header>
          <blockquote className={styles.fullQuote}>{dialogReview.description}</blockquote>
        </dialog>
      </div>
    </section>
  );
}
