import { useEffect, useRef, type ReactNode } from 'react';
import styles from './about-story.module.css';

export function AboutStory({ children }: { children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!body.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      const beats = new Map<Element, number>();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        const group = element.parentElement;
        const beat = group ? beats.get(group) ?? 0 : 0;
        element.style.setProperty('--story-delay', Math.min(beat, 3) * 85 + 'ms');
        element.dataset.seen = 'true';
        if (group) beats.set(group, beat + 1);
        observer.unobserve(element);
      }
    }, { threshold: .12 });
    body.current.querySelectorAll('[data-story]').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return <div ref={body} className={styles.story}>{children}</div>;
}
