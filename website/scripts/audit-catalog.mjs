// Read-only checks against the public website. Pass a local or production origin.
const origin = new URL(process.argv[2] || 'http://localhost:3002').origin;
const res = await fetch(origin + '/api/catalog', { signal: AbortSignal.timeout(45000) });
if (!res.ok) throw new Error('Catalog returned HTTP ' + res.status);
const catalog = await res.json();
if (!catalog.available) throw new Error('Catalog temporarily unavailable');

const titles = new Map();
const brochureStatus = new Map();
const findings = [];
for (const product of catalog.products) {
  const issues = [];
  const title = product.title.trim().toLowerCase();
  if (!title) issues.push('Missing title');
  if (!titles.has(title)) titles.set(title, []);
  titles.get(title).push(product.slug);
  if (!product.descriptionIntro?.trim()) issues.push('Missing description');
  if (!product.specSections?.some(s => s.fields.some(f => f.key.trim() && f.value.trim()))) issues.push('Missing specifications');
  if (product.specPdfUrl) {
    const url = new URL(product.specPdfUrl, origin);
    if (url.origin !== origin && url.origin !== 'https://res.cloudinary.com') {
      issues.push('External brochure needs manual verification');
    } else {
      if (!brochureStatus.has(url.href)) {
        try {
          const response = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000) });
          brochureStatus.set(url.href, response.ok ? '' : 'Brochure HTTP ' + response.status);
        } catch { brochureStatus.set(url.href, 'Brochure request failed'); }
      }
      if (brochureStatus.get(url.href)) issues.push(brochureStatus.get(url.href));
    }
  }
  if (issues.length) findings.push({ slug: product.slug, issues });
}
const duplicateTitles = [...titles.values()].filter(slugs => slugs.length > 1);
console.log(JSON.stringify({ products: catalog.products.length, duplicateTitles, findings }, null, 2));
