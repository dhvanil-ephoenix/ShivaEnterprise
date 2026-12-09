// Measure initial page progress independently of React hydration.
(() => {
  const revealMs = 160;
  // Keep navigation progress on the document even if hydration replaces the loader node.
  const state = document.createElement('style');
  document.head.appendChild(state);
  const sheet = state.sheet;
  sheet.insertRule('body:has([data-site-loader]) { overflow: hidden; }', 0);
  sheet.insertRule(':root [data-site-loader] { --sl-progress: 1; }', 1);
  const display = sheet.cssRules[1].style;
  const settled = new WeakSet();
  let highest = 1;
  let frame = 0;
  function measure() {
    frame = 0;
    const downloaded = new Set(performance.getEntriesByType('resource').map(entry => entry.name));
    const assets = document.querySelectorAll('script[src], link[rel="stylesheet"], img:not([loading="lazy"])');
    let complete = 0;
    for (const asset of assets) {
      if (settled.has(asset) || asset.complete || asset.sheet || downloaded.has(asset.currentSrc || asset.src || asset.href)) complete++;
    }
    // The browser exposes completed resources, not an exact download percentage.
    const parsed = document.readyState !== 'loading';
    highest = Math.max(highest, Math.min(99, Math.round(94 * complete / Math.max(1, assets.length)) + (parsed ? 5 : 1)));
    display.setProperty('--sl-progress', String(highest));
  }
  function update(event) {
    if (event.target instanceof Element) settled.add(event.target);
    if (!frame) frame = requestAnimationFrame(measure);
  }
  function onStateChange() {
    cancelAnimationFrame(frame);
    if (document.readyState !== 'complete') {
      measure();
      return;
    }
    document.removeEventListener('load', update, true);
    document.removeEventListener('error', update, true);
    document.removeEventListener('readystatechange', onStateChange);
    sheet.deleteRule(0);
    display.transition = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'none' : `opacity ${revealMs}ms ease-in`;
    display.setProperty('--sl-progress', '100');
    display.opacity = '0';
    setTimeout(() => {
      display.display = 'none';
      performance.mark('shiva:loader-finished');
      window.dispatchEvent(new Event('shiva:loader-finished'));
    }, revealMs);
  }
  document.addEventListener('load', update, true);
  document.addEventListener('error', update, true);
  document.addEventListener('readystatechange', onStateChange);
  onStateChange();
})();
