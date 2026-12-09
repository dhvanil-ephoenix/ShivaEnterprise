'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLanguage } from '@/context/language-context';
import { contactInquiryHref } from '@/shared/utils/contact-inquiry';
import { HERO_SLIDES } from '@/config/hero';
import { HeroProofBar } from './hero-proof-bar';
import {
  IconMessageCircle,
  IconArrowUpRight,
} from '@tabler/icons-react';

import styles from './hero-section.module.css';

const AUTOPLAY_MS = 6500;
const MOBILE_AUTOPLAY_MS = 3500;
const COUNT = HERO_SLIDES.length;

export function HeroSection() {
  const { locale, t } = useLanguage();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const heroRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);
  const remainingMs = useRef(AUTOPLAY_MS);
  const timedSlide = useRef(0);
  const lastInterval = useRef(AUTOPLAY_MS);

  useEffect(() => {
    const phone = window.matchMedia('(max-width: 599px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncControls = () => {
      setIsMobile(phone.matches);
      setReduceMotion(motion.matches);
    };
    syncControls();
    phone.addEventListener('change', syncControls);
    motion.addEventListener('change', syncControls);
    return () => {
      phone.removeEventListener('change', syncControls);
      motion.removeEventListener('change', syncControls);
    };
  }, []);

  useEffect(() => {
    const syncVisibility = () => setPageVisible(!document.hidden);
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  const activeInterval = isMobile ? MOBILE_AUTOPLAY_MS : AUTOPLAY_MS;
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting));
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const isPaused = (!isMobile && (isInteracting || hasFocus)) || !pageVisible || !heroVisible || reduceMotion === true;
  const autoplay = !isPaused;

  useEffect(() => {
    if (timedSlide.current !== currentSlide || lastInterval.current !== activeInterval) {
      remainingMs.current = activeInterval;
      timedSlide.current = currentSlide;
      lastInterval.current = activeInterval;
    }
    if (!autoplay) return;
    const startedAt = performance.now();
    const timer = setTimeout(() => setCurrentSlide((prev) => (prev + 1) % COUNT), remainingMs.current);
    return () => {
      clearTimeout(timer);
      remainingMs.current = Math.max(0, remainingMs.current - (performance.now() - startedAt));
    };
  }, [currentSlide, autoplay, activeInterval]);

  return (
    <section
      ref={heroRef}
      data-nav-hero
      className={styles.hero}
      aria-label={t('home.hero.aria_label')}
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      }}
    >
      {/* Background Slides: Dynamic panoramic environments with machinery grounded on earth */}
      <div className={styles.backdropSlides} aria-hidden="true">
        {HERO_SLIDES.map((slide, index) => {
          const isCurrent = index === currentSlide;
          const isNext = index === (currentSlide + 1) % COUNT;
          if (!isCurrent && !isNext) return null;

          return (
            <div
              key={slide.id}
              className={`${styles.backdropSlide} ${isCurrent ? styles.backdropActive : ''}`}
              aria-hidden="true"
            >
              <Image
                src={slide.image}
                alt={t(slide.imageLabelKey)}
                fill
                priority={isCurrent && currentSlide === 0}
                loading={isCurrent ? 'eager' : 'lazy'}
                quality={95}
                className={`${styles.backdropImage} machinery-photo`}
                sizes="(max-width: 599px) max(100vw, calc(180svh - 38rem)), (max-width: 860px) 100vw, max(100vw, 180svh)"
              />
            </div>
          );
        })}
        {/* Cinematic gradient overlay for contrast, text readability & seamless integration */}
        <div className={styles.backdropOverlay} aria-hidden="true" />
      </div>

      <div className={styles.slidePicker} role="group" aria-label={t('home.hero.aria_label')}>
        {HERO_SLIDES.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={t(`${slide.slideKey}.eyebrow`)}
            aria-pressed={index === currentSlide}
            onClick={() => setCurrentSlide(index)}
          />
        ))}
      </div>

      <div className={`site-container-wide ${styles.main}`}>
        <div className={styles.contentRow}>
          <div className={styles.copy} aria-live={autoplay ? 'off' : 'polite'} aria-atomic="true">
            <div className={`${styles.eyebrow} shiva-eyebrow`}>
              <span className={styles.stack}>
                {HERO_SLIDES.map((slide, index) => (
                  <span
                    key={slide.id}
                    className={index === currentSlide ? styles.active : styles.inactive}
                    aria-hidden={index !== currentSlide}
                  >
                    {t(`${slide.slideKey}.eyebrow`)}
                  </span>
                ))}
              </span>
            </div>

            <div className={`${styles.headline} ${styles.stack}`} lang={locale}>
              {HERO_SLIDES.map((slide, index) => {
                const Heading = index === 0 ? 'h1' : 'span';
                const isCurrent = index === currentSlide;
                const inactiveClass = index === 0 ? styles.inactiveHeading : styles.inactive;
                return (
                  <Heading
                    key={slide.id}
                    className={isCurrent ? styles.active : inactiveClass}
                    aria-hidden={index > 0 && !isCurrent ? true : undefined}
                  >
                    {t(`${slide.slideKey}.title1`)}{' '}
                    <span className={styles.headlineAccent}>
                      {t(`${slide.slideKey}.titleAccent`)}
                    </span>
                  </Heading>
                );
              })}
            </div>

            <p className={`${styles.description} ${styles.stack} type-lead`}>
              {HERO_SLIDES.map((slide, index) => (
                <span
                  key={slide.id}
                  className={index === currentSlide ? styles.active : styles.inactive}
                  aria-hidden={index !== currentSlide}
                >
                  <span className={styles.descriptionFull}>{t(`${slide.slideKey}.description`)}</span>
                  <span className={styles.descriptionShort}>{t(`${slide.slideKey}.mobileDescription`)}</span>
                </span>
              ))}
            </p>

            <div className={styles.actions}>
              <Link href="/products" className={styles.primary}>
                {t('home.hero.explore_products')}
                <span className={styles.arrow}>
                  <IconArrowUpRight size={20} aria-hidden="true" />
                </span>
              </Link>
              <Link href={contactInquiryHref()} className={styles.secondary}>
                <IconMessageCircle size={21} stroke={1.6} aria-hidden="true" />
                {t('home.hero.instant_inquiry')}
              </Link>
            </div>
          </div>
        </div>

      </div>

      <HeroProofBar />
    </section>
  );
}
