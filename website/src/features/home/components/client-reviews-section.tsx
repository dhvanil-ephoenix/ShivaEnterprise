'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '@/context/language-context';
import styles from './client-reviews-section.module.css';

interface ReviewItem {
  id: string;
  rating: number; // 4 or 5
  textKey: string;
  authorKey: string;
  locationKey: string;
  avatarType: 'photo' | 'initials';
  initials?: string;
  accentBg?: string;
  avatarSvg?: React.ReactNode;
}

export function ClientReviewsSection() {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLElement>(null);
  const col1Ref = useRef<HTMLDivElement>(null);
  const col2Ref = useRef<HTMLDivElement>(null);
  const col3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const section = sectionRef.current;
    const col1 = col1Ref.current;
    const col2 = col2Ref.current;
    const col3 = col3Ref.current;
    if (!section || !col1 || !col2 || !col3) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', () => {
      // Column 1 rises from 190px down to resting 0px
      gsap.fromTo(
        col1,
        { y: 190 },
        {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            end: 'bottom 20%',
            scrub: 1,
          },
        }
      );

      // Column 2 starts lower (350px down), rises to resting 0px (margin-top provides 44px stagger)
      gsap.fromTo(
        col2,
        { y: 350 },
        {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            end: 'bottom 20%',
            scrub: 1.15,
          },
        }
      );

      // Column 3 rises from 230px down to resting 0px
      gsap.fromTo(
        col3,
        { y: 230 },
        {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            end: 'bottom 20%',
            scrub: 0.95,
          },
        }
      );
    });

    return () => {
      mm.revert();
    };
  }, []);

  const column1: ReviewItem[] = [
    {
      id: 'rev-1',
      rating: 5,
      textKey: 'home.reviews.card1_text',
      authorKey: 'home.reviews.card1_author',
      locationKey: 'home.reviews.card1_location',
      avatarType: 'photo',
      accentBg: '#dbeafe',
      avatarSvg: (
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="24" cy="24" r="24" fill="#3b82f6" />
          <circle cx="24" cy="18" r="8" fill="#fde047" />
          <path d="M12 40c0-6.627 5.373-12 12-12s12 5.373 12 12" fill="#1e40af" />
        </svg>
      ),
    },
    {
      id: 'rev-4',
      rating: 4,
      textKey: 'home.reviews.card4_text',
      authorKey: 'home.reviews.card4_author',
      locationKey: 'home.reviews.card4_location',
      avatarType: 'photo',
      accentBg: '#fed7aa',
      avatarSvg: (
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="24" cy="24" r="24" fill="#f97316" />
          <circle cx="24" cy="18" r="8" fill="#ffedd5" />
          <path d="M12 40c0-6.627 5.373-12 12-12s12 5.373 12 12" fill="#9a3412" />
        </svg>
      ),
    },
  ];

  const column2: ReviewItem[] = [
    {
      id: 'rev-2',
      rating: 5,
      textKey: 'home.reviews.card2_text',
      authorKey: 'home.reviews.card2_author',
      locationKey: 'home.reviews.card2_location',
      avatarType: 'photo',
      accentBg: '#fecdd3',
      avatarSvg: (
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="24" cy="24" r="24" fill="#e11d48" />
          <circle cx="24" cy="18" r="8" fill="#ffe4e6" />
          <path d="M12 40c0-6.627 5.373-12 12-12s12 5.373 12 12" fill="#881337" />
        </svg>
      ),
    },
    {
      id: 'rev-5',
      rating: 5,
      textKey: 'home.reviews.card5_text',
      authorKey: 'home.reviews.card5_author',
      locationKey: 'home.reviews.card5_location',
      avatarType: 'photo',
      accentBg: '#bbf7d0',
      avatarSvg: (
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="24" cy="24" r="24" fill="#16a34a" />
          <circle cx="24" cy="18" r="8" fill="#dcfce7" />
          <path d="M12 40c0-6.627 5.373-12 12-12s12 5.373 12 12" fill="#14532d" />
        </svg>
      ),
    },
  ];

  const column3: ReviewItem[] = [
    {
      id: 'rev-3',
      rating: 5,
      textKey: 'home.reviews.card3_text',
      authorKey: 'home.reviews.card3_author',
      locationKey: 'home.reviews.card3_location',
      avatarType: 'initials',
      initials: 'HM',
    },
    {
      id: 'rev-6',
      rating: 5,
      textKey: 'home.reviews.card6_text',
      authorKey: 'home.reviews.card6_author',
      locationKey: 'home.reviews.card6_location',
      avatarType: 'initials',
      initials: 'LC',
    },
  ];

  const renderStars = (count: number) => {
    return (
      <div className={styles.stars} aria-label={`${count} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={star <= count ? styles.starFilled : styles.starOutline}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
    );
  };

  const renderCard = (review: ReviewItem) => (
    <article key={review.id} className={styles.card}>
      <div>
        {renderStars(review.rating)}
        <p className={styles.quote}>{t(review.textKey)}</p>
      </div>
      <div className={styles.author}>
        <div className={styles.avatar}>
          {review.avatarType === 'initials' ? (
            <span>{review.initials}</span>
          ) : (
            <div className={styles.avatarImage}>{review.avatarSvg}</div>
          )}
        </div>
        <div className={styles.authorMeta}>
          <span className={styles.authorName}>{t(review.authorKey)}</span>
          <span className={styles.authorLocation}>{t(review.locationKey)}</span>
        </div>
      </div>
    </article>
  );

  return (
    <section
      id="reviews"
      ref={sectionRef}
      className={styles.reviewsSection}
      aria-labelledby="home-reviews-title"
    >
      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="home-reviews-title" className={styles.title}>
            {t('home.reviews.title')}
          </h2>
          <p className={`description-copy ${styles.subtitle}`}>{t('home.reviews.subtitle')}</p>
        </header>

        <div className={styles.grid}>
          <div ref={col1Ref} className={styles.column}>
            {column1.map(renderCard)}
          </div>
          <div ref={col2Ref} className={`${styles.column} ${styles.columnStaggered}`}>
            {column2.map(renderCard)}
          </div>
          <div ref={col3Ref} className={styles.column}>
            {column3.map(renderCard)}
          </div>
        </div>
      </div>
    </section>
  );
}
