'use client';

import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { BlogIndexContent } from './public-content';

// Scene choreography adapted from the 8B IT Support template. See /licenses/8b-it-support.txt.
export function useJournalMotion(root: RefObject<HTMLDivElement | null>, locale: string, content: BlogIndexContent) {
  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      tall: '(min-height: 500px)',
      portraits: '(min-width: 981px)',
    }, ({ conditions }) => {
      if (!conditions?.motion) return;
      const holdPortraits = conditions.portraits && conditions.tall;
      const all = (selector: string) => Array.from(page.querySelectorAll<HTMLElement>(selector));
      let edge = window.scrollY;
      let direction = 0;
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => {
        const y = self.scroll();
        if (direction !== self.direction) {
          direction = self.direction;
          edge = y;
        }
        if (y < 80 || (direction < 0 && edge - y > 40)) delete page.dataset.navAway;
        else if (direction > 0 && y - edge > 24) page.dataset.navAway = '';
      } });

      all('[data-settle]').forEach(element => {
        gsap.fromTo(element, { x: 48, clipPath: 'inset(0% 100% 0% 0%)' }, {
          x: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.out', clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        });
      });
      const frame = page.querySelector<HTMLElement>('[data-featured-frame]');
      const visual = frame?.querySelector<HTMLElement>('[data-featured-visual]');
      if (frame && visual) {
        const reveal = gsap.timeline({
          defaults: { ease: 'power2.out' },
          scrollTrigger: { trigger: frame, start: 'top 94%', end: 'top 60%', scrub: .35 },
        });
        reveal.fromTo(frame, { clipPath: 'inset(3% 4% 3% 4% round 34px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, 0);
        reveal.fromTo(visual, { scale: 1.09 }, { scale: 1 }, 0);
      }

      const index = page.querySelector<HTMLElement>('[data-profiles]');
      const profiles = all('[data-profile]');
      if (holdPortraits && index) {
        index.dataset.held = '';
        index.style.setProperty('--portrait-end', String(profiles.length + 1));
      }
      profiles.forEach((profile, i) => {
        const text = profile.querySelector<HTMLElement>('[data-profile-text]');
        const image = profile.querySelector<HTMLElement>('[data-portrait]');
        if (!text || !image) return;
        if (holdPortraits) {
          profile.style.setProperty('--profile-row', String(i + 1));
          ScrollTrigger.create({ trigger: text, start: 'top 60%', end: 'bottom 60%',
            onToggle: self => profile.toggleAttribute('data-active', self.isActive) });
          if (i === 0) return;
        }
        gsap.fromTo(image, { clipPath: 'circle(0% at 0% 0%)' }, { clipPath: 'circle(150% at 0% 0%)', ease: 'none',
          scrollTrigger: { trigger: holdPortraits ? text : profile, start: holdPortraits ? 'top 72%' : 'top 92%',
            end: holdPortraits ? 'top 48%' : 'top 55%', scrub: .5 } });
      });


      return () => {
        delete page.dataset.navAway;
        if (index) delete index.dataset.held;
        index?.style.removeProperty('--portrait-end');
        profiles.forEach(profile => { delete profile.dataset.active; profile.style.removeProperty('--profile-row'); });
      };
    }, page);

    // Recalculate scroll positions when the page dimensions or fonts change.
    let raf = 0;
    let active = true;
    const refresh = () => {
      if (!active || raf) return;
      raf = requestAnimationFrame(() => { raf = 0; ScrollTrigger.refresh(); });
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(page);
    void document.fonts.ready.then(refresh);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      media.revert();
    };
  }, [root, locale, content]);
}
