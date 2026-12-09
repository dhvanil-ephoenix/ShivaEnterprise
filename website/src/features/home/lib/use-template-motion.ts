'use client';

import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Existing site Lenis owns scrolling. This hook owns only this page's animations.
export function useTemplateMotion(root: RefObject<HTMLDivElement | null>, contentKey: string) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    const select = <T extends HTMLElement>(selector: string) => page.querySelector<T>(selector)!;
    const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector, page);
    let disposed = false;

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const opening = select('[data-home-opening]');
      const seed = select('[data-home-seed]');
      const door = select('[data-home-door]');
      const process = select('[data-home-process]');
      const photo = select('[data-home-photo]');
      const offset = (element: HTMLElement) => {
        let x = 0, y = 0;
        for (let node: HTMLElement | null = element; node && node !== opening; node = node.offsetParent as HTMLElement | null) {
          x += node.offsetLeft;
          y += node.offsetTop;
        }
        return { x, y };
      };
      gsap.set(door, { visibility: 'hidden' });
      const openingMotion = gsap.timeline({
        scrollTrigger: { trigger: opening, start: 'top top', end: () => `+=${process.offsetTop}`, scrub: .7, invalidateOnRefresh: true },
      });
      openingMotion.to(seed, {
        x: () => offset(door).x - offset(seed).x,
        y: () => offset(door).y - offset(seed).y,
        scaleX: () => door.offsetWidth / seed.offsetWidth,
        scaleY: () => door.offsetHeight / seed.offsetHeight,
        borderRadius: () => getComputedStyle(door).borderRadius,
        duration: 1, ease: 'none',
      }, 0).to(photo, { scale: .83, borderRadius: '120px 180px 120px 120px', duration: .85, ease: 'none' }, 0)
        .fromTo(all('[data-home-mark]'), { rotation: -90, scale: .3 }, { rotation: 0, scale: 1, stagger: .05, duration: .25 }, .65)
        .set(door, { visibility: 'visible' }, 1).set(seed, { visibility: 'hidden' }, 1);
      all('[data-home-shape]').forEach((shape, index) => {
        openingMotion.to(shape, { x: index % 2 ? 180 : -180, y: 180 + index * 35, rotation: index % 2 ? 120 : -120, scale: 1.6, duration: .65 }, 0);
      });
      all('[data-home-heading]').forEach(heading => {
        gsap.from(heading, { y: 35, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: heading, start: 'top 95%', once: true } });
      });
      const contact = select('[data-home-contact]');
      gsap.from(contact, { y: 60, scale: .94, borderTopLeftRadius: '32px', borderTopRightRadius: '32px', ease: 'none', scrollTrigger: { trigger: contact, start: 'top 95%', end: 'top 25%', scrub: .6 } });
    }, page);

    media.add('(min-width: 1000px) and (min-height: 800px) and (prefers-reduced-motion: no-preference)', () => {
      const pin = page.querySelector<HTMLElement>('[data-home-pin]');
      const track = page.querySelector<HTMLElement>('[data-home-track]');
      const viewport = page.querySelector<HTMLElement>('[data-home-product-viewport]');
      // Short screens keep the accessible native horizontal scroller.
      if (!pin || !track || !viewport || pin.offsetHeight > window.innerHeight - 90 || track.scrollWidth <= viewport.clientWidth) return;
      gsap.set(viewport, { overflowX: 'clip' });
      const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      const productCards = all('[data-home-product]');
      gsap.set(productCards, { y: 0, rotation: 0 });
      const setters = productCards.map(card => ({ y: gsap.quickSetter(card, 'y', 'px'), rotation: gsap.quickSetter(card, 'rotation', 'deg') }));
      const curve = () => productCards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        const position = gsap.utils.clamp(-1.2, 1.2, (rect.left + rect.width / 2 - window.innerWidth / 2) / window.innerWidth);
        setters[index].y(16 * position * position);
        setters[index].rotation(4 * position);
      });
      const tween = gsap.to(track, {
        x: () => -distance(), ease: 'none', onUpdate: curve,
        scrollTrigger: { trigger: pin, start: 'top 90px', end: () => `+=${distance()}`, pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1, onRefresh: curve },
      });
      const onFocus = (event: FocusEvent) => {
        const card = (event.target as HTMLElement).closest<HTMLElement>('[data-home-product]');
        const trigger = tween.scrollTrigger;
        if (!card || !trigger) return;
        viewport.scrollLeft = 0;
        const x = Math.min(distance(), Math.max(0, card.offsetLeft - 32));
        window.scrollTo({ top: trigger.start + x, behavior: 'instant' });
      };
      track.addEventListener('focusin', onFocus);
      return () => track.removeEventListener('focusin', onFocus);
    }, page);

    const refresh = () => { if (!disposed) ScrollTrigger.refresh(); };
    void document.fonts.ready.then(refresh);
    const timer = window.setTimeout(refresh, 300);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      media.revert();
    };
  }, [root, contentKey]);
}
