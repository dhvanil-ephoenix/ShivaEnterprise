function observeCardGrid(grid: HTMLElement) {
  const visible = new Set<HTMLElement>();
  const registered = new Set<HTMLElement>();
  let lastWave = -1;
  let waveEnds = 0;
  let frame = 0;

  const launch = () => {
    frame = 0;
    if (grid.hasAttribute('data-receiving') || !visible.size) return;
    const now = performance.now();
    const cards = Array.from(grid.children).filter((card) => !card.hasAttribute('data-landing-card'));
    let previousWave = -1;
    let beat = 0;
    let start = now;
    cards.forEach((element, rank) => {
      const card = element as HTMLElement;
      if (!visible.delete(card)) return;
      const wave = rank < 2 ? 0 : 1 + Math.floor((rank - 2) / 3);
      const pair = wave === 0;
      if (wave !== previousWave) {
        start = wave > lastWave ? Math.max(now, Math.min(waveEnds, now + 850)) : now;
        previousWave = wave;
        beat = 0;
      }
      const duration = pair ? 650 : 440;
      const delay = Math.round(start - now) + beat++ * (pair ? 145 : 85);
      card.dataset.wave = pair ? 'pair' : 'rush';
      card.style.setProperty('--side', rank % 2 === 0 ? '-1' : '1');
      card.style.setProperty('--arrival-delay', delay + 'ms');
      card.style.setProperty('--arrival-duration', duration + 'ms');
      card.dataset.arrival = 'entered';
      lastWave = wave;
      waveEnds = Math.max(waveEnds, now + delay + duration);
      viewport.unobserve(card);
    });
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(launch); };
  const viewport = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const card = entry.target as HTMLElement;
      if (entry.isIntersecting && entry.intersectionRatio >= .12) visible.add(card);
      else visible.delete(card);
    }
    queue();
  }, { threshold: [0, .12], rootMargin: '0px 0px -3% 0px' });
  const landing = new MutationObserver(queue);
  landing.observe(grid, { attributes: true, attributeFilter: ['data-receiving'] });
  return {
    add(card: HTMLElement) {
      registered.add(card);
      viewport.observe(card);
    },
    remove(card: HTMLElement) {
      visible.delete(card);
      registered.delete(card);
      viewport.unobserve(card);
      if (!registered.size) {
        cancelAnimationFrame(frame);
        viewport.disconnect();
        landing.disconnect();
        cardGrids.delete(grid);
      }
    },
  };
}

const cardGrids = new WeakMap<HTMLElement, ReturnType<typeof observeCardGrid>>();

export function revealCatalogCard(node: HTMLElement | null) {
  if (!node || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const grid = node.parentElement;
  if (!grid) return;
  const sequence = cardGrids.get(grid) ?? observeCardGrid(grid);
  cardGrids.set(grid, sequence);
  node.dataset.arrival = 'waiting';
  sequence.add(node);
  return () => {
    sequence.remove(node);
    delete node.dataset.arrival;
    delete node.dataset.wave;
    node.style.removeProperty('--side');
    node.style.removeProperty('--arrival-duration');
    node.style.removeProperty('--arrival-delay');
  };
}

export function revealCatalogItem(node: HTMLElement | null) {
  if (!node || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    node.dataset.entered = 'true';
    observer.disconnect();
  }, { threshold: 0.08 });

  observer.observe(node);
  return () => observer.disconnect();
}
