'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import ReactLenis, { useLenis } from 'lenis/react';
import { usePathname, useRouter } from 'next/navigation';
import 'lenis/dist/lenis.css';

interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

function getSectionAnchorTarget(target: HTMLElement) {
  const desktopTarget = target.dataset.desktopScrollTarget;
  if (desktopTarget && window.matchMedia('(min-width: 1024px)').matches) {
    return document.getElementById(desktopTarget) ?? target;
  }
  return target.id === 'catalog-collection'
    ? document.getElementById('collection-title') ?? target
    : target;
}

function getSectionAnchorOffset() {
  const headerHeight = document.querySelector('.site-header-navbar')?.getBoundingClientRect().height ?? 0;
  return headerHeight + 12;
}

function getSectionScrollTop(target: HTMLElement) {
  // The full-height machinery stage already reserves room for the navbar.
  if (target.matches('#details[data-stage]')) {
    return Math.max(0, window.scrollY + target.getBoundingClientRect().top);
  }
  const anchor = getSectionAnchorTarget(target);
  const margin = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
  const offset = Math.max(margin, getSectionAnchorOffset());
  return Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - offset);
}

function getHashTarget(hash: string) {
  if (hash.startsWith('#contact-form?')) return document.getElementById('contact-form');
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

function scrollToSection(top: number, lenis: ReturnType<typeof useLenis>) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lenis) lenis.scrollTo(top, { duration: 0.9, immediate: reduce, force: true });
  else window.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' });
}

function RouteScrollManager() {
  const pathname = usePathname();
  const router = useRouter();
  const lenis = useLenis();
  const currentRouteRef = useRef('');
  const browserBackRef = useRef(false);

  // Let the browser and App Router restore the saved position for Back/Forward.
  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'auto';
    }
  }, []);

  // 2. Track scroll position continuously for current pathname and record route history
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Track previous and current route for reliable back navigation
    const fullCurrent = window.location.pathname + (window.location.search || '');
    currentRouteRef.current = fullCurrent;
    const currentStored = sessionStorage.getItem('shiva_current_route');
    if (currentStored && currentStored !== fullCurrent) {
      sessionStorage.setItem('shiva_previous_route', currentStored);
    }
    sessionStorage.setItem('shiva_current_route', fullCurrent);

    let timeoutId: NodeJS.Timeout;
    const handleScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const scrollY = String(window.scrollY);
        const route = window.location.pathname + window.location.search;
        sessionStorage.setItem('shiva_scroll_' + route, scrollY);
        sessionStorage.setItem('shiva_scroll_' + pathname, scrollY);
      }, 100);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [pathname]);

  // Mark browser history navigation so the custom hash handler does not
  // override the position restored by the App Router/browser.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      const nextRoute = window.location.pathname + window.location.search;
      browserBackRef.current = nextRoute !== currentRouteRef.current;

      // A real history navigation takes priority over the site's fallback
      // restoration markers, which are only used by handleSmartBack pushes.
      sessionStorage.removeItem('shiva_is_back');
      sessionStorage.removeItem('shiva_pending_scroll_route');
      sessionStorage.removeItem('shiva_pending_scroll_y');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // 4. Global link click handler:
  // - Saves current scroll position and section ID before navigating away
  // - Handles scroll-to-top if clicking logo/home on current page
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement)?.closest('a');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href');
      if (!href) return;

      // Route same-page section links through Lenis once instead of letting a
      // native hash jump race the scroll animation.
      if (!anchor.hasAttribute('data-managed-scroll')) {
        try {
          const url = new URL(anchor.href, window.location.href);
          const current = new URL(window.location.href);
          if (url.origin === current.origin && url.pathname === current.pathname && url.hash) {
            const target = getHashTarget(url.hash);
            if (target) {
              e.preventDefault();
              if (url.href !== current.href) window.history.pushState(null, '', url.href);
              if (target.matches('[data-desktop-scroll-target], [data-focus-on-anchor]')) target.focus({ preventScroll: true });
              scrollToSection(getSectionScrollTop(target), lenis);
              return;
            }
          }
        } catch {
          // Keep the normal link behavior if its URL cannot be parsed.
        }
      }

      try {
        const url = new URL(anchor.href, window.location.href);
        const isSameOrigin = url.origin === window.location.origin;

        if (isSameOrigin) {
          const isOtherPageHash = Boolean(url.hash) && (url.pathname !== window.location.pathname || url.search !== window.location.search);
          if (isOtherPageHash) {
            const currentRoute = window.location.pathname + (window.location.search || '');
            sessionStorage.setItem('shiva_scroll_' + currentRoute, String(window.scrollY));
            sessionStorage.setItem('shiva_scroll_' + pathname, String(window.scrollY));
            // An intentional hash navigation takes priority over stale back-scroll restoration.
            sessionStorage.removeItem('shiva_is_back');
            sessionStorage.removeItem('shiva_pending_scroll_route');
            sessionStorage.removeItem('shiva_pending_scroll_y');
            e.preventDefault();
            router.push(url.pathname + url.search + url.hash, { scroll: false });
            return;
          }
          const isCurrentPage = url.pathname === window.location.pathname && !url.hash;
          if (isCurrentPage) {
            // Clicking current page link (e.g. logo or footer home link) -> scroll to top
            if (lenis) lenis.scrollTo(0, { immediate: false, duration: 0.8, force: true });
            else window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
          } else {
            // Navigating to a different page -> save current section and scroll position
            const section = anchor.closest('section[id], [data-section-id]');
            let sectionId = section?.getAttribute('data-section-id') || section?.id || '';
            if (!sectionId) {
              const anyIdEl = anchor.closest('[id]');
              const rawId = anyIdEl?.id || '';
              if (rawId && rawId !== 'root' && !rawId.startsWith('__')) {
                sectionId = rawId;
              }
            }
            if (sectionId) {
              sessionStorage.setItem('shiva_origin_section', sectionId);
              sessionStorage.setItem('shiva_last_target_section', sectionId);
              sessionStorage.setItem('shiva_section_' + pathname, sectionId);
            }
            const scrollY = String(window.scrollY);
            sessionStorage.setItem(
              'shiva_scroll_' + (window.location.pathname + window.location.search),
              scrollY
            );
            sessionStorage.setItem('shiva_scroll_' + pathname, scrollY);
            sessionStorage.setItem('shiva_last_origin_path', pathname);
          }
        }
      } catch {
        // Safe URL parse fallback
      }
    };

    document.addEventListener('click', handleGlobalClick, { capture: true });
    return () => document.removeEventListener('click', handleGlobalClick, { capture: true });
  }, [lenis, pathname, router]);

  // 5. On route change, handle restoration or top reset
  useLayoutEffect(() => {
    const isBrowserBack = browserBackRef.current;
    browserBackRef.current = false;

    if (isBrowserBack) {
      // Next.js/browser restore the saved history entry position. Avoid
      // overriding it with the site's route/hash restoration logic.
      return;
    }

    const isBack = sessionStorage.getItem('shiva_is_back') === '1';

    const currentRoute =
      typeof window !== 'undefined' ? window.location.pathname + window.location.search : pathname;
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    const originSection = typeof window !== 'undefined' ? sessionStorage.getItem('shiva_origin_section') : '';
    const lastTarget = typeof window !== 'undefined' ? sessionStorage.getItem('shiva_last_target_section') : '';

    const isHome = pathname === '/';
    const savedBackScroll = isBack
      ? sessionStorage.getItem('shiva_pending_scroll_route') === currentRoute
        ? sessionStorage.getItem('shiva_pending_scroll_y')
        : sessionStorage.getItem('shiva_scroll_' + currentRoute) ||
        sessionStorage.getItem('shiva_scroll_' + pathname)
      : null;
    const targetSection = savedBackScroll !== null
      ? ''
      : hash || (isBack && isHome ? (originSection || lastTarget || sessionStorage.getItem('shiva_section_' + pathname)) : '');

    if (targetSection) {
      const restoreScroll = () => {
        const secEl = getHashTarget('#' + targetSection);
        if (secEl) {
          const targetY = getSectionScrollTop(secEl);
          const animateTarget = Boolean(hash) && !isBack && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (lenis) lenis.scrollTo(targetY, { duration: 0.9, immediate: !animateTarget, force: true });
          else window.scrollTo({ top: targetY, behavior: animateTarget ? 'smooth' : 'instant' });
        } else {
          const savedY = parseFloat(
            sessionStorage.getItem('shiva_scroll_' + currentRoute) ||
            sessionStorage.getItem('shiva_scroll_' + pathname) ||
            '0'
          );
          if (savedY > 0) {
            if (lenis) {
              lenis.scrollTo(savedY, { immediate: true, force: true });
            }
            window.scrollTo({ top: savedY, behavior: 'instant' });
          }
        }
      };

      if (hash && !isBack) {
        const main = document.getElementById('main-content');
        // Keep the new page out of view until its destination has been positioned.
        main?.setAttribute('data-positioning-section', '');
        let frame: number;
        let previousTop: number | undefined;
        const started = performance.now();
        const settleTime = hash === 'details' ? 400 : 120;
        let stableSince = started;
        const scrollWhenReady = (now: number) => {
          const target = getHashTarget(window.location.hash);
          if (window.location.hash !== '#' + hash) {
            main?.removeAttribute('data-positioning-section');
            return;
          }
          if (target && document.body.style.overflow !== 'hidden') {
            const top = getSectionScrollTop(target);
            if (previousTop === undefined || Math.abs(previousTop - top) > 1) stableSince = now;
            previousTop = top;
            if (now - stableSince >= settleTime) {
              lenis?.resize();
              if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
              else window.scrollTo({ top, behavior: 'instant' });
              main?.removeAttribute('data-positioning-section');
              if (target.matches('[data-desktop-scroll-target], [data-focus-on-anchor]')) target.focus({ preventScroll: true });
              if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                main?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
              }
              return;
            }
          }
          if (now - started < 5000) frame = requestAnimationFrame(scrollWhenReady);
          else main?.removeAttribute('data-positioning-section');
        };
        frame = requestAnimationFrame(scrollWhenReady);
        return () => {
          cancelAnimationFrame(frame);
          main?.removeAttribute('data-positioning-section');
        };
      }
      // Perform fast restoration immediately and re-verify after DOM layout settles
      restoreScroll();
      const timer1 = setTimeout(restoreScroll, 60);
      const timer2 = setTimeout(restoreScroll, 200);
      const timer3 = isBack ? setTimeout(restoreScroll, 500) : undefined;
      const clearBackFlagTimer = isBack
        ? setTimeout(() => sessionStorage.removeItem('shiva_is_back'), 600)
        : undefined;
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
        if (timer3) clearTimeout(timer3);
        if (clearBackFlagTimer) clearTimeout(clearBackFlagTimer);
      };
    } else if (isBack) {
      // Returning to a non-homepage route -> restore this route's saved scroll position
      const restoreSavedScroll = () => {
        const pendingRoute = sessionStorage.getItem('shiva_pending_scroll_route');
        const savedY = parseFloat(
          (pendingRoute === currentRoute
            ? sessionStorage.getItem('shiva_pending_scroll_y')
            : null) ||
          sessionStorage.getItem('shiva_scroll_' + currentRoute) ||
          sessionStorage.getItem('shiva_scroll_' + pathname) ||
          '0'
        );
        if (savedBackScroll !== null) {
          if (lenis) {
            lenis.scrollTo(savedY, { immediate: true, force: true });
          }
          window.scrollTo({ top: savedY, behavior: 'instant' });
        }
      };
      restoreSavedScroll();
      const timer1 = setTimeout(restoreSavedScroll, 60);
      const timer2 = setTimeout(restoreSavedScroll, 200);
      const timer3 = setTimeout(restoreSavedScroll, 500);
      const clearBackFlagTimer = setTimeout(
        () => {
          sessionStorage.removeItem('shiva_is_back');
          sessionStorage.removeItem('shiva_pending_scroll_route');
          sessionStorage.removeItem('shiva_pending_scroll_y');
        },
        600
      );
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
        clearTimeout(timer3);
        clearTimeout(clearBackFlagTimer);
      };
    } else {
      // Forward navigation without hash -> fresh page starts immediately at top (0, 0)
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true });
      }
    }
  }, [pathname, lenis]);

  return null;
}

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.11,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        // Keep finger swipes native, including on laptops that also have a trackpad.
        syncTouch: false,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
      }}
    >
      <RouteScrollManager />
      {children}
    </ReactLenis>
  );
}

export default SmoothScrollProvider;
