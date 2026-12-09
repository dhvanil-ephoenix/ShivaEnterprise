import { useEffect, type RefObject } from 'react';
import { useLenis } from 'lenis/react';

export function useCategoryScrollSnap(sectionRef: RefObject<HTMLElement | null>, enabled: boolean) {
  const lenis = useLenis();

  useEffect(() => {
    const section = sectionRef.current;
    if (!enabled || !section) return;

    let previousY = window.scrollY;
    let startY = previousY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let touching = false;
    let snappedY: number | null = null;

    const settle = () => {
      timer = undefined;
      if (touching || (window.visualViewport && window.visualViewport.scale !== 1)) return;
      const y = window.scrollY;
      if (y === startY) return;
      const rect = section.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      // On short screens, align the entering edge so all content stays reachable.
      const fromBelow = y < startY;
      const alignBottom = fromBelow && rect.height > window.innerHeight - inset + 2;
      const distance = alignBottom ? rect.bottom - window.innerHeight : rect.top - inset;
      const initialDistance = distance + y - startY;
      const radius = window.innerHeight * 0.28;
      if (snappedY !== null || Math.abs(distance) < 2 || Math.abs(distance) > radius ||
          Math.abs(distance) >= Math.abs(initialDistance)) return;

      const top = y + distance;
      snappedY = top;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (lenis) lenis.scrollTo(top, { duration: 0.36, immediate: reduce });
      else window.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' });
    };
    const onScroll = () => {
      if (timer === undefined) startY = previousY;
      previousY = window.scrollY;
      if (snappedY !== null && Math.abs(previousY - snappedY) > window.innerHeight * 0.32) snappedY = null;
      clearTimeout(timer);
      timer = setTimeout(settle, 110);
    };
    const onTouchStart = () => { touching = true; };
    const onTouchEnd = (event: TouchEvent) => {
      touching = event.touches.length > 0;
      if (!touching && timer === undefined) settle();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [enabled, lenis, sectionRef]);
}
