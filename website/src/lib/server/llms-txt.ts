import { machineryQuestions } from '@/config/machinery-questions';
import { pageMetadata } from '@/config/page-metadata';
import 'server-only';
import { ABOUT_STRENGTHS } from '@/config/about';
import { getBrandItems } from '@/config/brands';
import { buildOrganizationSchema } from '@/config/seo';
import { blogPostPath } from '@/features/blog/posts';
import type { BlogPost } from '@/features/blog/posts';
import { officeAddress, siteConfig } from '@/config/site.config';
import { getProductsForBrand } from '@/features/brands/lib/brand-directory';
import type { CatalogSnapshot } from '@/lib/catalog';
import {
  brandPath,
  categoryDescription,
  categoryPath,
  getCategoryBrandEntries,
  getCategoryCards,
  getCategoryCollection,
} from '@/lib/catalog-navigation';
import { translate } from '@/lib/i18n';
import type { DetailedProduct } from '@/types/machinery';

export interface LlmsRenderOptions {
  baseUrl?: string;
  publicPages?: readonly string[];
  blogArticles?: readonly BlogPost[];
}

const publicMetadata = new Map<string, { title: string; description: string }>(
  Object.values(pageMetadata)
    .filter((page) => !('noIndex' in page && page.noIndex))
    .map((page) => [page.path, page]),
);
const optionalRoutes = new Set(['/privacy', '/terms', '/blogs']);

function normalizeOrigin(baseUrl = siteConfig.siteUrl): string {
  return baseUrl.replace(/\/+$/, '');
}

function cleanText(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

function escapeLinkLabel(value: string): string {
  return cleanText(value).replace(/\[/g, '\\[').replace(/\]/g, '\\]');
}

function truncateAtWord(value: string, maxLength: number): string {
  const normalized = cleanText(value);
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, maxLength - 3);
  const lastSpace = sliced.lastIndexOf(' ');
  const cutoff = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cutoff.trimEnd()}...`;
}

function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function resolvePublicPages(override?: readonly string[]): string[] {
  let discovered: string[] = [];
  if (override) {
    discovered = [...override];
  } else if (process.env.SITEMAP_PUBLIC_PAGES) {
    try {
      const parsed: unknown = JSON.parse(process.env.SITEMAP_PUBLIC_PAGES);
      if (Array.isArray(parsed)) {
        discovered = parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      discovered = [];
    }
  }

  const knownOrder = [...publicMetadata.keys()];
  if (!discovered.length) return knownOrder;

  const discoveredSet = new Set(discovered);
  const orderedKnown = knownOrder.filter((route) => discoveredSet.has(route));
  const extraRoutes = discovered
    .filter((route) => !publicMetadata.has(route))
    .sort();
  return [...orderedKnown, ...extraRoutes];
}

function formatExtraPageTitle(route: string): string {
  return route
    .replace(/^\/+/, '')
    .split(/[/-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || 'Page';
}

function formatOfficeHours(): string {
  const { days, opensDisplay, closesDisplay } = siteConfig.officeHours;
  const firstDay = days[0]?.slice(0, 3) ?? 'Mon';
  const lastDay = days[days.length - 1]?.slice(0, 3) ?? 'Sat';
  return `${firstDay}-${lastDay}, ${opensDisplay} - ${closesDisplay} IST`;
}

function buildHeaderLines(
  catalog: CatalogSnapshot,
  origin: string,
  rootCategoryCount: number,
  brandCount: number,
): string[] {
  const organizationSchema = buildOrganizationSchema(origin);
  const heading = `# ${siteConfig.name}`;

  const lines: string[] = [
    heading,
    '',
    `> ${cleanText(organizationSchema.description)}`,
    '',
    `Official website: ${origin} | Dynamic catalog-backed overview for AI assistants and search crawlers.`,
    '',
    '## Corporate Identity & Contact',
    `- **Legal Name**: ${siteConfig.legalName}`,
    `- **Business Focus**: ${siteConfig.tagline}`,
    `- **Corporate Office**: ${officeAddress('corporate')}`,
    `- **Head Office**: ${officeAddress('head')}`,
    `- **Sales & Helpline**: ${siteConfig.contact.primaryPhone} / ${siteConfig.contact.secondaryPhone}`,
    `- **Landline**: ${siteConfig.contact.landline}`,
    `- **WhatsApp**: ${siteConfig.contact.whatsappLink}`,
    `- **Email**: ${siteConfig.contact.email}`,
    `- **Office Hours**: ${formatOfficeHours()}`,
    `- **Service Coverage**: ${siteConfig.offices.region}, Pan-India & International Export`,
    catalog.available
      ? `- **Live Catalog Status**: Online (${pluralize(rootCategoryCount, 'root category', 'root categories')}, ${pluralize(catalog.categories.length, 'total collection')}, ${pluralize(brandCount, 'brand')}, ${pluralize(catalog.products.length, 'published model')})`
      : '- **Live Catalog Status**: Temporarily unavailable (retry shortly; catalog entries are omitted rather than invented)',
    '',
    '## Core Capabilities & Services',
    ...ABOUT_STRENGTHS.map((strength) => {
      const title = cleanText(translate('en', strength.titleKey));
      const desc = cleanText(translate('en', strength.descKey));
      return `- **${title}**: ${desc}`;
    }),
  ];

  return lines;
}

function buildNavigationLines(
  catalog: CatalogSnapshot,
  origin: string,
  mode: 'summary' | 'full',
  publicPagesOverride?: readonly string[],
  blogArticles: readonly BlogPost[] = [],
): string[] {
  const routes = new Set([...resolvePublicPages(publicPagesOverride), '/blogs']);
  const primaryLines: string[] = [];
  const optionalLines: string[] = [];

  for (const route of routes) {
    const meta = publicMetadata.get(route);
    const title = meta?.title.split(' | ')[0] ?? formatExtraPageTitle(route);
    const description = meta?.description ?? `${title} page on ${siteConfig.name}.`;
    const href = `${origin}${route === '/' ? '' : route}`;
    const line = `- [${escapeLinkLabel(title)}](${href}): ${description}`;
    if (optionalRoutes.has(route)) {
      optionalLines.push(line);
    } else {
      primaryLines.push(line);
    }
  }

  if (mode === 'summary') {
    const countNote = catalog.available
      ? `Includes all ${pluralize(catalog.products.length, 'published model')} with technical specifications and brochure links.`
      : 'Full category, brand, and model reference (live when the catalog API is online).';
    primaryLines.push(
      `- [Full Machinery Catalog (llms-full.txt)](${origin}/llms-full.txt): ${countNote}`,
    );
  } else {
    primaryLines.push(
      `- [Compact Overview (llms.txt)](${origin}/llms.txt): Concise executive summary and top-level category/brand index.`,
    );
    for (const post of blogArticles) {
      optionalLines.push(`- [${escapeLinkLabel(post.title)}](${origin}${blogPostPath(post)}): ${post.summary}`);
    }
  }
  primaryLines.push(
    `- [XML Sitemap](${origin}/sitemap.xml): Complete machine-readable index of all public and catalog URLs.`,
  );

  const socialLabels: Record<string, string> = {
    facebook: 'Facebook',
    twitter: 'X (Twitter)',
    instagram: 'Instagram',
    youtube: 'YouTube',
  };
  for (const [network, url] of Object.entries(siteConfig.social)) {
    const label = socialLabels[network] ?? (network.charAt(0).toUpperCase() + network.slice(1));
    optionalLines.push(`- [${label}](${url}): Official ${siteConfig.name} ${label} channel.`);
  }

  return [
    '',
    '## Key Pages & Machine-Readable Endpoints',
    ...primaryLines,
    ...(optionalLines.length ? ['', '## Optional', ...optionalLines] : []),
  ];
}

function formatProductMeta(product: DetailedProduct, origin: string): string[] {
  const details: string[] = [];
  if (product.brand?.name) details.push(`Brand: ${cleanText(product.brand.name)}`);
  if (product.horsepower) details.push(`Power: ${cleanText(product.horsepower)}`);
  if (product.variant) details.push(`Variant: ${cleanText(product.variant)}`);
  if (product.series?.name) details.push(`Series: ${cleanText(product.series.name)}`);
  if (product.colours?.length) {
    details.push(`Colours: ${product.colours.map(cleanText).filter(Boolean).join(', ')}`);
  }
  if (product.specPdfUrl) {
    const pdfHref = product.specPdfUrl.startsWith('/')
      ? `${origin}${product.specPdfUrl}`
      : product.specPdfUrl;
    details.push(`Spec PDF: ${pdfHref}`);
  }
  return details;
}

function formatProductSpecs(product: DetailedProduct): string {
  const fields = (product.specSections ?? []).flatMap((section) =>
    section.fields
      .filter((field) => field.key && field.value)
      .map((field) => `${cleanText(field.key)}: ${cleanText(field.value)}`),
  );
  return fields.join('; ');
}

function formatProductBullet(
  product: DetailedProduct,
  origin: string,
): string {
  const slugOrId = product.slug || product.id;
  const url = `${origin}/products/${encodeURIComponent(slugOrId)}`;
  const meta = formatProductMeta(product, origin);
  const intro = product.descriptionIntro ? truncateAtWord(product.descriptionIntro, 180) : '';
  const specs = formatProductSpecs(product);

  const suffixParts: string[] = [];
  if (meta.length) suffixParts.push(meta.join(' | '));
  if (intro) suffixParts.push(intro);
  if (specs) suffixParts.push(`Specs: ${specs}`);
  if (product.horsepower?.trim()) {
    const power = cleanText(product.horsepower);
    suffixParts.push(`What power is listed for ${cleanText(product.title)}? ${/^\d+(?:\.\d+)?$/.test(power) ? power + ' HP' : power}.`);
  }

  const suffix = suffixParts.length ? `: ${suffixParts.join(' — ')}` : '';
  return `- [${escapeLinkLabel(product.title)}](${url})${suffix}`;
}

function getDescendantCategories(catalog: CatalogSnapshot, rootId: string) {
  const ids = new Set([rootId]);
  for (let prev = -1; prev !== ids.size;) {
    prev = ids.size;
    for (const category of catalog.categories) {
      if (category.parentId && ids.has(category.parentId)) ids.add(category.id);
    }
  }
  ids.delete(rootId);
  return catalog.categories.filter((category) => ids.has(category.id));
}

function renderSummaryCatalogSections(
  catalog: CatalogSnapshot,
  origin: string,
  rootCards: ReturnType<typeof getCategoryCards>,
  brands: ReturnType<typeof getBrandItems>,
): string[] {
  const lines: string[] = [
    '',
    '## Machinery Categories',
    `- [Machinery Catalog](${origin}/products): ${pluralize(rootCards.length, 'root category', 'root categories')} and ${pluralize(catalog.products.length, 'published model')}.`,
  ];

  for (const card of rootCards) {
    const slug = card.slug ?? '';
    const collection = slug ? getCategoryCollection(catalog, slug) : null;
    const groupNames = (collection?.groups ?? []).map((group) => cleanText(group.name));
    const groupPreview = groupNames.length
      ? ` (${groupNames.slice(0, 6).join(', ')}${groupNames.length > 6 ? `, +${groupNames.length - 6} more` : ''})`
      : '';
    const desc = collection ? categoryDescription(collection.products, card.name) : undefined;
    const summary = desc ? ` — ${cleanText(desc)}` : '';
    lines.push(
      `- [${escapeLinkLabel(card.name)}](${origin}${card.href}): ${pluralize(card.products.length, 'model')}${groupPreview}${summary}`,
    );
  }

  lines.push('', '## Machinery Brands');
  for (const brand of brands) {
    const matched = getProductsForBrand(catalog, brand);
    lines.push(
      `- [${escapeLinkLabel(brand.name)}](${origin}${brandPath(brand.slug)}): ${pluralize(matched.length, 'model')} listed.`,
    );
  }

  return lines;
}

function renderFullCatalogSections(
  catalog: CatalogSnapshot,
  origin: string,
  rootCards: ReturnType<typeof getCategoryCards>,
  brands: ReturnType<typeof getBrandItems>,
): string[] {
  const lines: string[] = ['', '## Complete Machinery Catalog'];
  const renderedProductIds = new Set<string>();
  const renderedCategoryIds = new Set<string>();
  const renderedBrandFilterPaths = new Set<string>();
  const brandEntries = getCategoryBrandEntries(catalog);

  for (const card of rootCards) {
    renderedCategoryIds.add(card.id);
    const slug = card.slug ?? '';
    const collection = slug ? getCategoryCollection(catalog, slug) : null;
    const desc = collection ? categoryDescription(collection.products, card.name) : undefined;
    const descendants = getDescendantCategories(catalog, card.id);
    const subtreeIds = new Set([card.id, ...descendants.map((item) => item.id)]);
    const subtreeBrandEntries = brandEntries.filter((entry) => subtreeIds.has(entry.category.id));

    lines.push('', `### ${cleanText(card.name)} (${pluralize(card.products.length, 'model')})`);
    lines.push(`Category models: ${origin}${card.href}`);
    if (desc) lines.push(cleanText(desc));

    if (descendants.length) {
      for (const sub of descendants) renderedCategoryIds.add(sub.id);
      lines.push(
        `Subcategories: ${descendants
          .map((sub) => {
            const subUrl = `${origin}${categoryPath(sub.slug)}`;
            return `[${escapeLinkLabel(sub.name)}](${subUrl})`;
          })
          .join(', ')}`,
      );
    }

    if (subtreeBrandEntries.length) {
      for (const entry of subtreeBrandEntries) renderedBrandFilterPaths.add(entry.path);
      lines.push(
        `Brand Filters: ${subtreeBrandEntries
          .map((entry) =>
            `[${escapeLinkLabel(`${entry.brandName} in ${entry.category.name}`)}](${origin}${entry.path})`)
          .join(', ')}`,
      );
    }

    if (!card.products.length) {
      lines.push('- No published models listed in this category yet.');
      continue;
    }
    for (const product of card.products) {
      renderedProductIds.add(product.id);
      lines.push(formatProductBullet(product, origin));
    }
  }

  const remainingCategories = catalog.categories.filter(
    (category) => !renderedCategoryIds.has(category.id),
  );
  const remainingBrandEntries = brandEntries.filter(
    (entry) => !renderedBrandFilterPaths.has(entry.path),
  );
  const uncategorized = catalog.products.filter((product) => !renderedProductIds.has(product.id));
  if (remainingCategories.length || remainingBrandEntries.length || uncategorized.length) {
    lines.push('', '### Additional Machinery & Collections');
    for (const category of remainingCategories) {
      const subUrl = `${origin}${categoryPath(category.slug)}`;
      lines.push(`- [${escapeLinkLabel(category.name)}](${subUrl})`);
    }
    for (const entry of remainingBrandEntries) {
      lines.push(
        `- [${escapeLinkLabel(`${entry.brandName} in ${entry.category.name}`)}](${origin}${entry.path})`,
      );
    }
    for (const product of uncategorized) {
      lines.push(formatProductBullet(product, origin));
    }
  }

  lines.push('', '## Machinery Brands Directory');
  for (const brand of brands) {
    const matched = getProductsForBrand(catalog, brand);
    const preview = matched
      .slice(0, 8)
      .map((product) => cleanText(product.title))
      .join(', ');
    const suffix = preview
      ? ` — Models: ${preview}${matched.length > 8 ? ` (+${matched.length - 8} more)` : ''}`
      : '';
    lines.push(
      `- [${escapeLinkLabel(brand.name)}](${origin}${brandPath(brand.slug)}): ${pluralize(matched.length, 'model')}${suffix}`,
    );
  }

  return lines;
}

function renderLlmsDocument(
  catalog: CatalogSnapshot,
  mode: 'summary' | 'full',
  options: LlmsRenderOptions = {},
): string {
  const origin = normalizeOrigin(options.baseUrl);
  const rootCards = getCategoryCards(catalog);
  const brands = getBrandItems(catalog.brands);
  const lines = buildHeaderLines(catalog, origin, rootCards.length, brands.length);

  if (mode === 'full') {
    lines.push('', '## Machinery inquiries', `Source: ${origin}/#faq`,
      ...machineryQuestions('en').map(([question, answer]) => `- **${question}** ${answer}`));
  }

  if (!catalog.available) {
    lines.push(
      '',
      '## Live Catalog Unavailable',
      `- [Machinery Catalog](${origin}/products): Check back shortly or contact our sales team directly for current machinery stock and pricing.`,
      `- [Request Quotation](${origin}/contact): Direct inquiry form and office contact details.`,
    );
    lines.push(...buildNavigationLines(catalog, origin, mode, options.publicPages, options.blogArticles));
    return `${lines.join('\n')}\n`;
  }

  lines.push(
    ...(mode === 'summary'
      ? renderSummaryCatalogSections(catalog, origin, rootCards, brands)
      : renderFullCatalogSections(catalog, origin, rootCards, brands)),
  );
  lines.push(...buildNavigationLines(catalog, origin, mode, options.publicPages, options.blogArticles));
  return `${lines.join('\n')}\n`;
}

/** Build the concise llmstxt.org-compliant `/llms.txt` index from the live catalog. */
export function buildLlmsTxt(catalog: CatalogSnapshot, options?: LlmsRenderOptions): string {
  return renderLlmsDocument(catalog, 'summary', options);
}

/** Build the expanded `/llms-full.txt` catalog reference with models and technical specs. */
export function buildLlmsFullTxt(catalog: CatalogSnapshot, options?: LlmsRenderOptions): string {
  return renderLlmsDocument(catalog, 'full', options);
}

/** Return plain-text HTTP response with safe caching semantics for available vs offline catalogs. */
export function createLlmsResponse(
  body: string,
  catalogAvailable: boolean,
  canonicalPath: '/llms.txt' | '/llms-full.txt',
  baseUrl = siteConfig.siteUrl,
): Response {
  const origin = normalizeOrigin(baseUrl);
  const headers: Record<string, string> = {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  };

  if (catalogAvailable) {
    headers['Cache-Control'] = 'public, max-age=0, must-revalidate';
    headers.Link = `<${origin}${canonicalPath}>; rel="canonical"`;
    return new Response(body, { status: 200, headers });
  }

  headers['Cache-Control'] = 'no-store';
  headers['Retry-After'] = '60';
  return new Response(body, { status: 503, headers });
}
