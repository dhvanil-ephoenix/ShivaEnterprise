'use client';
import {useEffect} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';
import {MotionPathPlugin} from 'gsap/MotionPathPlugin';
// Port of the supplied Arco GSAP scenes. Existing application Lenis owns scrolling.
export function useArcoMotion(root, contentKey) {
 useEffect(()=>{
 const page=root.current;if(!page)return;
 gsap.registerPlugin(ScrollTrigger,SplitText,MotionPathPlugin);
 const media=gsap.matchMedia();
 // Wide phones in landscape also use the unpinned, touch-first layout.
 const desktopMotion = '(min-width: 861px) and (prefers-reduced-motion: no-preference) and (not ((pointer: coarse) and (max-width: 959px) and (max-height: 520px)))';
 const byId=id=>page.querySelector('#'+id);
 const queueMotion=fn=>fn();
 let disposed=false;
 const context=gsap.context(()=>{
 media.add(desktopMotion,()=>{
 page.querySelectorAll('[data-rise]').forEach(el=>gsap.from(el,{y:42,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 92%',once:true}}));
 page.querySelectorAll('[data-notch]').forEach(el=>gsap.fromTo(el,{clipPath:'circle(0% at 100% 0%)'},{clipPath:'circle(150% at 100% 0%)',duration:1.2,ease:'power3.inOut',scrollTrigger:{trigger:el,start:'top 85%',once:true}}));
 page.querySelectorAll('[data-dock]').forEach(el=>gsap.from(el.children,{x:-44,opacity:0,stagger:.08,duration:.7,scrollTrigger:{trigger:el,start:'top 90%',once:true}}));
 });
if (byId("routes")) {

queueMotion(() => {
  media.add('(min-width: 861px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)', () => {
    const section = byId('routes');
    const route = section.querySelector('.ro__route');
    const rider = section.querySelector('.ro__rider');
    const stops = [...section.querySelectorAll('.ro__stop')];
    const dots = section.querySelectorAll('.ro__dot');
    const fill = section.querySelector('.ro__fill');
    const charged = getComputedStyle(fill).clipPath;
    const full = charged.replace(/^inset\((\S+) \S+/, 'inset($1 0%');
    const red = getComputedStyle(page).getPropertyValue('--color-6').trim();
    const white = getComputedStyle(page).getPropertyValue('--color-3').trim();
    section.setAttribute('data-stage', '');
    const length = route.getTotalLength();
    const samples = Array.from({ length: 241 }, (_, i) => route.getPointAtLength(length * i / 240));
    const at = stops.map(stop => {
      const x = +stop.getAttribute('cx'), y = +stop.getAttribute('cy');
      let best = 0, distance = Infinity;
      samples.forEach((point, i) => {
        const d = (point.x - x) ** 2 + (point.y - y) ** 2;
        if (d < distance) { distance = d; best = i / 240; }
      });
      return best;
    });
    gsap.set(route, { strokeDasharray: length });
    const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      id: 'routes', trigger: section.querySelector('.ro__stage'), start: 'top top', end: 'bottom bottom', scrub: .6
    }});
    timeline
      .fromTo(route, { strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1 }, 0)
      .fromTo(rider, { motionPath: { path: route, align: route, alignOrigin: [.5, .5], start: 0, end: 0 } }, { motionPath: { path: route, align: route, alignOrigin: [.5, .5], start: 0, end: 1 }, duration: 1 }, 0)
      .fromTo(fill, { clipPath: full }, { clipPath: charged, duration: .94 }, 0);
    stops.forEach((stop, i) => {
      timeline
        .fromTo(stop, { fill: white, scale: 1, transformOrigin: '50% 50%' }, { fill: red, scale: 1.35, duration: .03 }, at[i] - .015)
        .fromTo(dots[i], { scale: 0 }, { scale: 1, duration: .03 }, at[i] - .015);
    });
    return () => section.removeAttribute('data-stage');
  });
});

}
if (byId('service')) {
  media.add(`${desktopMotion} and (min-height: 580px)`, () => {
    const section = byId('service');
    const viewport = section.querySelector('.se__viewport');
    const track = section.querySelector('.se__track');
    section.setAttribute('data-stage', '');
    const timeline = gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: {
        id: 'service', trigger: section.querySelector('.se__stage'),
        start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true,
      },
    });
    timeline.fromTo(track, { x: 0 }, { x: () => Math.min(0, viewport.clientWidth - track.scrollWidth) }, 0)
      .fromTo(track.querySelectorAll('.se__photo'), { xPercent: 6 }, { xPercent: -6 }, 0);
    // The last photo begins outside the horizontal clip. Decode both before
    // the reader reaches the pinned track, without competing with the hero.
    const warmPhotos = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      warmPhotos.disconnect();
      for (const image of track.querySelectorAll('img')) {
        image.loading = 'eager';
        void image.decode().catch(() => {});
      }
    }, { rootMargin: '100% 0px' });
    warmPhotos.observe(section);
    return () => {
      warmPhotos.disconnect();
      section.removeAttribute('data-stage');
    };
  });
}

queueMotion(() => {
  media.add(desktopMotion, () => {
    const section = byId('footer');
    if (!section) return;
    const mark = section.querySelector('.ft__mark');
    if (!mark) return;
    const split = SplitText.create(mark, { type: 'chars' });
    gsap.timeline({ scrollTrigger: {
      id: 'footer', trigger: mark, start: 'top bottom', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true
    }}).fromTo(split.chars, {
      x: (i, char) => (mark.offsetWidth / 2 - (char.offsetLeft + char.offsetWidth / 2)) * .55
    }, { x: 0, ease: 'power2.out' });
    return () => split.revert();
  });
}, { near: byId('footer') });

 },page);
 // Loading a bitmap into a sized card does not move its scroll triggers.
 // Recalculate when section geometry changes, after any active scroll.
 const refresh = () => {
   if (!disposed) ScrollTrigger.refresh(true);
 };
 void document.fonts.ready.then(refresh);
 const observer = new ResizeObserver(refresh);
 observer.observe(page);
 for (const section of page.children) observer.observe(section);
 return () => {
   disposed = true;
   observer.disconnect();
   media.revert();
   context.revert();
 };
 },[root,contentKey]);
}
