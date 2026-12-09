'use client';

import Image from 'next/image';
import { IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { createGlassTransition } from '../lib/glass-transition';

import './lumina-interactive-list.css';

import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';
import {
  type LuminaSlide,
  LUMINA_SLIDES,
} from '@/config/about';

export type { LuminaSlide };

const fullSizes = 'max(100vw, 179svh)';
const portraitSizes = 'max(100vw, 100svh)';

function photoSources(name: string, widths: number[]) {
  return widths.map(width => `/images/about/slides/${name}-${width}.avif ${width}w`).join(', ');
}

interface LuminaInteractiveListProps {
  customSlides?: LuminaSlide[];
}

export function LuminaInteractiveList({ customSlides }: LuminaInteractiveListProps) {
  const { t } = useLanguage();

  const slides: LuminaSlide[] = useMemo(() => {
    if (customSlides && customSlides.length > 0) return customSlides;
    return LUMINA_SLIDES.map((slide) => ({
      media: slide.media,
      compressedName: slide.compressedName,
      title: t(`${slide.slideKey}.title`),
      description: t(`${slide.slideKey}.description`),
      categoryTag: t(`${slide.slideKey}.categoryTag`),
    }));
  }, [customSlides, t]);
  return <SlideShow key={slides.map(slide => slide.media).join('|')} slides={slides} />;
}

function SlideShow({ slides }: { slides: LuminaSlide[] }) {
  const { t } = useLanguage();
  const frame = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createGlassTransition>>(null);
  const touch = useRef<{ x: number; y: number; time: number } | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [requested, setRequested] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [firstReady, setFirstReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const failed = useRef(new Set<number>());
  const next = (activeSlide + 1) % slides.length;
  const running = visible && !paused && firstReady && slides.length > 1 && requested === activeSlide && previous === null;
  const connection = typeof navigator !== 'undefined'
    ? (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    : undefined;
  const lookahead = running && !connection?.saveData && !failed.current.has(next) ? next : null;

  useEffect(() => () => {
    renderer.current?.dispose();
    renderer.current = null;
  }, []);

  function prepareGlass(from: HTMLImageElement, to: HTMLImageElement) {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    try {
      const glass = renderer.current ??= createGlassTransition(canvas);
      return glass?.prepare(from, to) ? glass : null;
    } catch {
      // Cross-origin custom photos can display even when texture uploads are unavailable.
      return null;
    }
  }

  useEffect(() => {
    if (lookahead === null) return;
    const from = frame.current?.querySelector<HTMLImageElement>('[data-layer="current"]');
    const to = frame.current?.querySelector<HTMLImageElement>(`[data-slide="${lookahead}"]`);
    if (!from || !to) return;
    let cancelled = false;
    let idle: number | undefined;
    const warm = () => {
      if (!cancelled && canvasRef.current?.hidden) prepareGlass(from, to);
    };
    Promise.all([from.decode(), to.decode()]).then(() => {
      if (cancelled) return;
      if (window.requestIdleCallback) idle = window.requestIdleCallback(warm, { timeout: 1200 });
      else warm();
    }).catch(() => {});
    return () => {
      cancelled = true;
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, [lookahead]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (previous === null || !canvas) return;
    const from = frame.current?.querySelector<HTMLImageElement>('[data-layer="previous"]');
    const to = frame.current?.querySelector<HTMLImageElement>('[data-layer="current"]');
    if (!from || !to) return;

    // Use the same decoded photos that are displayed before and after the transition.
    const glass = prepareGlass(from, to);
    if (!glass) return;
    canvas.classList.toggle('machinery-photo', !to.currentSrc.includes('/images/about/slides/'));
    canvas.hidden = false;
    glass.resize();
    glass.draw(0);
    const sizeObserver = new ResizeObserver(() => glass.resize());
    sizeObserver.observe(canvas);
    const progress = { value: 0 };
    const tween = gsap.to(progress, {
      value: 1,
      duration: 2.2,
      ease: 'power2.inOut',
      onUpdate: () => glass.draw(progress.value),
      onComplete: () => setPrevious(null),
    });
    const onContextLost = () => { canvas.hidden = true; };
    canvas.addEventListener('webglcontextlost', onContextLost);
    return () => {
      tween.kill();
      sizeObserver.disconnect();
      canvas.hidden = true;
      canvas.removeEventListener('webglcontextlost', onContextLost);
    };
  }, [activeSlide, previous]);

  useEffect(() => {
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden && document.readyState === 'complete');
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    if (frame.current) observer.observe(frame.current);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('load', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('load', sync);
    };
  }, []);

  function selectSlide(index: number) {
    setRequested(index);
    const image = frame.current?.querySelector<HTMLImageElement>(`[data-slide="${index}"]`);
    if (index !== activeSlide && image?.complete && image.naturalWidth) {
      setPrevious(activeSlide);
      setActiveSlide(index);
    }
  }

  function advance(direction: number) {
    for (let step = 1; step < slides.length; step++) {
      const next = (activeSlide + direction * step + slides.length) % slides.length;
      if (!failed.current.has(next)) { selectSlide(next); return; }
    }
  }

  return (
    <header className="lumina-showcase-container" aria-labelledby="about-hero-title">
      <div className="slider-wrapper" ref={frame} data-running={running}
        onTouchStart={event => {
          const point = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY, time: Date.now() } : null;
        }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={event => {
          const start = touch.current;
          touch.current = null;
          if (!start || Date.now() - start.time > 800) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.15) advance(dx < 0 ? 1 : -1);
        }}>
        <canvas ref={canvasRef} className="glass-transition" aria-hidden="true" hidden />
        {slides.map((slide, index) => {
          if (index !== activeSlide && index !== requested && index !== previous && index !== lookahead) return null;
          const layer = index === activeSlide ? 'current' : index === previous ? 'previous' : 'pending';
          return <picture key={slide.media}>
            {slide.compressedName && <>
              <source type="image/avif" media="(max-width: 540px) and (max-aspect-ratio: 3/5)"
                sizes={portraitSizes} srcSet={photoSources(slide.compressedName + '-square', [768, 1536])} />
              <source type="image/avif" sizes={fullSizes} srcSet={photoSources(slide.compressedName, [1080, 1440, 1920, 2752])} />
            </>}
            <Image src={slide.media} alt={slide.title} aria-hidden={index !== activeSlide} fill
            className={`slide-photo${slide.compressedName ? '' : ' machinery-photo'}`} data-layer={layer} data-slide={index}
            data-reveal={layer === 'current' && previous !== null}
            sizes={fullSizes}
            quality={85} loading="eager" fetchPriority={index === 0 && !firstReady ? 'high' : index === lookahead ? 'low' : 'auto'}
            onLoad={event => {
              event.currentTarget.classList.toggle('machinery-photo', !event.currentTarget.currentSrc.includes('/images/about/slides/'));
              failed.current.delete(index);
              if (index !== requested) return;
              setFirstReady(true);
              if (index !== activeSlide) {
                setPrevious(activeSlide);
                setActiveSlide(index);
              }
            }}
            onAnimationEnd={() => { if (index === activeSlide) setPrevious(null); }}
            onError={() => {
              failed.current.add(index);
              if (index === requested) {
                setRequested(activeSlide);
                advance(1);
              }
            }} />
          </picture>;
        })}

        <div className="slider-contrast-overlay" aria-hidden="true" />
        <PageBreadcrumb items={[{ label: t('navbar.about_us') }]} />
        <div className="site-container about-hero-copy">
          <p className="shiva-eyebrow">{t('about.since')} 2014</p>
          <h1 id="about-hero-title">{t('about.page_title', { company: siteConfig.name })}</h1>
          <div className="about-hero-captions">
            {slides.map((slide, index) => (
              <div key={slide.media} className="about-hero-caption" aria-hidden={index !== activeSlide}>
                <strong>{slide.title}</strong>
                <p className="description-copy">{slide.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Interactive Slide Navigation Progress Lines */}
        <nav className="site-container slides-navigation" aria-label={t('about.slides_navigation')}>
          {slides.map((slide, index) => (
            <button key={slide.media} type="button" aria-label={slide.title} aria-pressed={index === activeSlide}
              className={`slide-nav-item${index === activeSlide ? ' active' : ''}`}
              onClick={() => selectSlide(index)}>
              <span className="slide-progress-line" aria-hidden="true">
                <span className="slide-progress-fill" onAnimationEnd={() => { if (running) advance(1); }} />
              </span>
              <span className="slide-nav-title">{slide.title}</span>
            </button>
          ))}
          {slides.length > 1 && <button type="button" className="about-hero-playback"
            aria-label={t(paused ? 'about.resume_slides' : 'about.pause_slides')}
            onClick={() => setPaused(value => !value)}>
            {paused ? <IconPlayerPlay size={17} /> : <IconPlayerPause size={17} />}
          </button>}
        </nav>
      </div>

    </header>
  );
}

export { LuminaInteractiveList as Component };
export default LuminaInteractiveList;
