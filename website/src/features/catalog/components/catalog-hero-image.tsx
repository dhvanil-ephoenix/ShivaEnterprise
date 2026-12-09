import { useEffect, useRef } from 'react';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import styles from './catalog-browser.module.css';

function imageBox(image: HTMLImageElement) {
  const rect = image.getBoundingClientRect();
  const css = getComputedStyle(image);
  const left = parseFloat(css.paddingLeft);
  const right = parseFloat(css.paddingRight);
  const top = parseFloat(css.paddingTop);
  const bottom = parseFloat(css.paddingBottom);
  return { x: rect.left + left, y: rect.top + top, width: rect.width - left - right, height: rect.height - top - bottom };
}

export function CatalogHeroImage({ src, alt, target }: {
  src?: string | null;
  alt: string;
  target: HTMLDivElement | null;
}) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const origin = stage.current;
    if (!origin || !target || !src) return;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const flyer = new Image();
    flyer.className = styles.flightImage;
    flyer.alt = '';
    flyer.setAttribute('aria-hidden', 'true');
    const grid = target.closest<HTMLElement>('[data-flight-grid]');
    let frame = 0;
    const restore = () => {
      flyer.remove();
      delete origin.dataset.inFlight;
      delete target.dataset.inFlight;
      if (grid) delete grid.dataset.receiving;
    };
    const paint = () => {
      frame = 0;
      if (motionPreference.matches) { restore(); return; }
      const source = origin.querySelector('img');
      const destination = target.querySelector('img');
      if (!source?.naturalWidth || !destination) { restore(); return; }
      const from = imageBox(source);
      const to = imageBox(destination);
      const start = Math.max(0, scrollY + from.y - innerHeight * .48);
      const end = Math.max(start + 1, scrollY + to.y + to.height / 2 - innerHeight * .52);
      const amount = (scrollY - start) / (end - start);
      if (amount <= 0 || amount >= 1 || !from.width || !to.width) { restore(); return; }
      if (flyer.src !== source.currentSrc) flyer.src = source.currentSrc;
      if (!flyer.naturalWidth) return;
      const progress = amount * amount * (3 - 2 * amount);
      const mix = (first: number, last: number) => first + (last - first) * progress;
      const arc = Math.sin(progress * Math.PI);
      const width = mix(from.width, to.width) * (1 - .22 * arc);
      const height = mix(from.height, to.height) * (1 - .22 * arc);
      const centerX = mix(from.x + from.width / 2, to.x + to.width / 2);
      const centerY = mix(from.y + from.height / 2, to.y + to.height / 2);
      flyer.style.width = width + 'px';
      flyer.style.height = height + 'px';
      flyer.style.transform = `translate3d(${centerX - width / 2}px, ${centerY - height / 2 - 20 * arc}px, 0) rotate(${-2 * arc}deg)`;
      if (!flyer.isConnected) document.body.appendChild(flyer);
      origin.dataset.inFlight = target.dataset.inFlight = 'true';
      if (grid && target.closest('[data-landing-card]') === grid.firstElementChild) grid.dataset.receiving = 'true';
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const observer = new ResizeObserver(schedule);
    observer.observe(origin);
    observer.observe(target);
    flyer.onload = schedule;
    origin.addEventListener('load', schedule, true);
    motionPreference.addEventListener('change', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      flyer.onload = null;
      origin.removeEventListener('load', schedule, true);
      motionPreference.removeEventListener('change', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      restore();
    };
  }, [src, target]);

  return (
    <div ref={stage} className={styles.heroImage}>
      <SafeImage key={src || 'empty'} src={src} alt={alt} fill priority transparentProduct
        sizes="(max-width: 900px) 100vw, 45vw" className="object-contain" fallbackVariant="detail" />
    </div>
  );
}
