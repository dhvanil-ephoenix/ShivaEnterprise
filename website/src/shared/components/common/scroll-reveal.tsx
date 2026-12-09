'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';

export interface UseScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
}

/**
 * Universal hook for scroll-triggered reveal animations.
 */
export function useScrollReveal<T extends HTMLElement = HTMLElement>({
  threshold = 0.1,
  rootMargin = '0px 0px -40px 0px',
  once = true,
}: UseScrollRevealOptions = {}) {
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef<T | null>(null);

  const ref = useCallback(
    (node: T | null) => {
      elementRef.current = node;
      if (!node) return;

      if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
        setIsVisible(true);
        node.classList.add('is-in-view');
        return;
      }

      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setIsVisible(true);
        node.classList.add('is-in-view');
        return;
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            node.classList.add('is-in-view');
            if (once) observer.disconnect();
          } else if (!once) {
            setIsVisible(false);
            node.classList.remove('is-in-view');
          }
        },
        { threshold, rootMargin }
      );

      observer.observe(node);
    },
    [threshold, rootMargin, once]
  );

  return { ref, isVisible };
}

/**
 * Choreograph an entire section:
 * Phase 1: Machinery Visuals & Cards reveal FIRST ("pela img ave")
 * Phase 2: Category Pre-Badge & Section Title glide in smoothly ("pachi title ave")
 *          (ZERO text DOM manipulation - ensures 100% of gradient colors stay fully visible & intact)
 * Phase 3: Description & CTA Button glide in with soft focus
 */
function choreographSection(section: HTMLElement) {
  if (section.dataset.animExecuted === 'true') return;
  section.dataset.animExecuted = 'true';

  // 1. Discover Visual Cards / Media
  const cards = Array.from(
    section.querySelectorAll<HTMLElement>(
      '.category-card-wrapper, .right-cards-column > *, .bottom-left-artwork-area, .tractor-banner-art-box, ' +
      '.brand-card, .brand-card-item, .featured-card, .feature-card, .process-step-card, ' +
      '.why-export-card, .gallery-item, .gallery-card, .video-card, .value-card, .contact-card, ' +
      '[data-reveal="image"]'
    )
  );

  cards.forEach((c) => {
    if (!c.classList.contains('is-revealed')) {
      c.classList.add('anim-card-item');
    }
  });

  // 2. Discover Category Badge / Tag
  const badge = section.querySelector<HTMLElement>(
    '.category-pre-badge, .range-subtitle-pill, .product-range-pill, [data-badge], .badge'
  );
  if (badge && !badge.classList.contains('is-revealed')) {
    badge.classList.add('anim-badge-reveal');
  }

  // 3. Discover Section Title (Animates as whole container - preserves all gradient spans)
  const title = section.querySelector<HTMLElement>(
    '.explore-main-title, .brands-main-title, .featured-headline, .export-main-heading, ' +
    '.editorial-headline, .gallery-main-title, .video-hero-title, .contact-page-title, ' +
    '.about-hero-title, h1, h2, h3'
  );
  if (title && !title.classList.contains('is-revealed')) {
    title.classList.add('anim-title-reveal');
  }

  // 4. Discover Description / Subtext
  const desc = section.querySelector<HTMLElement>(
    '.explore-subtext, .brands-subtext, .featured-description, .export-lead-paragraph, ' +
    '.editorial-description, .gallery-sub-title, .video-hero-sub, .contact-lead-statement, ' +
    '.about-hero-sub, p'
  );
  if (desc && !desc.classList.contains('is-revealed')) {
    desc.classList.add('anim-desc-reveal');
  }

  // 5. Discover Action / CTA Button
  const btn = section.querySelector<HTMLElement>(
    '.category-view-all-btn, .view-all-btn-wrap, a[class*="btn"], button[class*="btn"]'
  );
  if (btn && !btn.classList.contains('is-revealed')) {
    btn.classList.add('anim-btn-reveal');
  }

  // === EXECUTE SYNCHRONIZED CHOREOGRAPHY ===

  // Phase 1: Cards / Visuals FIRST ("pela img ave")
  cards.forEach((c, idx) => {
    setTimeout(() => {
      c.classList.add('is-revealed');
    }, 40 + idx * 50);
  });

  // Phase 2: Badge & Title NEXT ("pachi title ave")
  const cardsWait = cards.length > 0 ? 40 + Math.min(260, cards.length * 50) : 40;

  setTimeout(() => {
    if (badge) badge.classList.add('is-revealed');
    if (title) title.classList.add('is-revealed');
  }, cardsWait);

  // Phase 3: Description & CTA Button
  setTimeout(() => {
    if (desc) desc.classList.add('is-revealed');
    if (btn) btn.classList.add('is-revealed');
  }, cardsWait + 160);

  // Mark complete to stabilize DOM
  setTimeout(() => {
    section.classList.add('anim-complete');
  }, cardsWait + 850);
}

/**
 * Global Supreme Scroll Reveal Engine.
 * Automatically scans and animates EVERY section across Home, About, Categories, Videos, Gallery, and Contact.
 * Works reactively across page navigations and client route changes.
 */
export function GlobalScrollRevealInit() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      document.querySelectorAll<HTMLElement>('section, div[id]').forEach((sec) => {
        sec.classList.add('anim-complete');
      });
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll<HTMLElement>('section, div[id]').forEach((sec) => {
        sec.classList.add('anim-complete');
      });
      return;
    }

    const observedSet = new WeakSet<Element>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            observer.unobserve(target);
            choreographSection(target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    const scanAndObserve = () => {
      // Find all key showcase sections intended for choreographed scroll reveal
      const sections = document.querySelectorAll<HTMLElement>(
        'div[id="categories"], div[id="brands"], div[id="featured"], ' +
        'div[id="why-us"], div[id="process"], div[id="specific-machinery"], ' +
        '.categories-showcase-section, .global-brands-section, .featured-machinery-section, ' +
        '.why-choose-export-section, .how-inquiries-work-section, .cta-and-stats-wrapper, ' +
        '.editorial-section, .gallery-hero-section, .video-hero-section, ' +
        '.contact-main-wrapper, [data-scroll-reveal], .scroll-reveal'
      );

      sections.forEach((sec) => {
        if (!observedSet.has(sec) && sec.dataset.animExecuted !== 'true') {
          observedSet.add(sec);

          // If section is above fold on initial page load, trigger smoothly
          const rect = sec.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.85 && rect.bottom > 0) {
            choreographSection(sec);
          } else {
            observer.observe(sec);
          }
        }
      });
    };

    // Defer scan until React has fully mounted and hydrated the current page
    const t1 = setTimeout(scanAndObserve, 150);
    const t2 = setTimeout(scanAndObserve, 500);

    // Window scroll/resize backup
    let ticking = false;
    const handleScrollOrResize = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          scanAndObserve();
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [pathname]);

  return null;
}

// Backward compatible wrappers
export type ScrollRevealVariant = 'image-first' | 'fade-up' | 'scale-in' | 'none';

export type ScrollRevealProps = React.HTMLAttributes<HTMLElement> & {
  as?: keyof HTMLElementTagNameMap;
  variant?: ScrollRevealVariant;
  delay?: number;
  staggerIndex?: number;
  once?: boolean;
  children: React.ReactNode;
};

export function ScrollReveal({
  as = 'div', variant = 'image-first', delay = 0, staggerIndex,
  once = true, className = '', style, children, ...props
}: ScrollRevealProps) {
  const { ref, isVisible } = useScrollReveal<HTMLElement>({ once });
  const calculatedDelay = typeof staggerIndex === 'number' ? delay + staggerIndex * 110 : delay;
  const combinedStyle = {
    ...style,
    ...(calculatedDelay > 0 ? { '--reveal-delay': calculatedDelay + 'ms' } : {}),
  } as React.CSSProperties;
  return React.createElement(as, {
    ...props, ref, 'data-scroll-reveal': variant,
    className: ('scroll-reveal ' + (isVisible ? 'is-in-view ' : '') + className).trim(),
    style: combinedStyle,
  }, children);
}

type RevealTargetProps = React.HTMLAttributes<HTMLElement> & {
  as?: keyof HTMLElementTagNameMap;
  children: React.ReactNode;
};

function RevealTarget({ kind, as = 'div', className = '', children, ...props }: RevealTargetProps & { kind: 'image' | 'text' | 'action'; }) {
  const classes = { image: 'reveal-img-target', text: 'reveal-text-target', action: 'reveal-action-target' };
  return React.createElement(as, { ...props, 'data-reveal': kind, className: (classes[kind] + ' ' + className).trim() }, children);
}

export function ScrollRevealImage(props: RevealTargetProps) { return <RevealTarget kind="image" {...props} />; }
export function ScrollRevealText(props: RevealTargetProps) { return <RevealTarget kind="text" {...props} />; }
export function ScrollRevealAction(props: RevealTargetProps) { return <RevealTarget kind="action" {...props} />; }
