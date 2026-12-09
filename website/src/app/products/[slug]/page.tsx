import { verifiedBrochure } from '@/lib/server/verified-brochure';
import { getRequestOrigin } from '@/lib/server/request-origin';
import { JsonLd } from '@/shared/components/common/json-ld';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/config/seo';
import { getCatalogSnapshot, getProductBySlug } from '@/lib/data';
import { brandPath, categoryPath } from '@/lib/catalog-navigation';
import {
  getOrderedCatalogProducts,
  resolveBrandByParam,
  resolveCategoryByParam,
} from '@/features/catalog/lib/products-catalog';
import { ProductCatalogUnavailable, ProductDetailView } from '@/features/catalog/components/product-detail-view';
import { siteConfig } from '@/config/site.config';
import type { DetailedProduct } from '@/types/machinery';

type PageProps = { params: Promise<{ slug: string; }>; };

function formatHorsepowerLabel(value: string): string {
  const trimmed = value.trim();
  return /\bhp\b/i.test(trimmed) ? trimmed : `${trimmed} HP`;
}

function buildProductDescription(product: DetailedProduct): string {
  const intro = product.descriptionIntro?.replace(/\s+/g, ' ').trim();
  if (intro && product.title.length + intro.length + 2 <= 160) {
    return intro.toLowerCase().includes(product.title.toLowerCase()) ? intro : `${product.title}. ${intro}`;
  }
  const modelSentence = intro?.split(/(?<=[.!?])\s+/).find(sentence =>
    sentence.length <= 160 && sentence.toLowerCase().includes(product.title.toLowerCase()),
  );
  if (modelSentence) return modelSentence;

  const summaryParts = [
    product.brand?.name,
    product.category?.name,
    product.horsepower ? formatHorsepowerLabel(product.horsepower) : null,
    product.variant,
    product.series?.name,
  ].filter(Boolean);

  const firstSpec = product.specSections?.flatMap(section => section.fields)
    .find(field => field.key.trim() && field.value.trim());
  if (firstSpec) {
    const facts = [product.title, ...summaryParts, `${firstSpec.key}: ${firstSpec.value}`];
    return [...new Set(facts)].join(' · ');
  }
  return summaryParts.length
    ? `${product.title} (${summaryParts.join(' · ')}) — technical specifications, images, and inquiry support at ${siteConfig.name}.`
    : `Explore ${product.title} technical specifications, images, and inquiry details at ${siteConfig.name}.`;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getCatalogSnapshot();
  const product = await getProductBySlug(slug);
  const category = product ? null : resolveCategoryByParam(catalog, slug);
  const brand = product || category ? null : resolveBrandByParam(catalog, getOrderedCatalogProducts(catalog), slug);
  const name = category?.name || brand?.name || product?.title;
  const canonicalPath = category
    ? categoryPath(category.slug)
    : brand
      ? brandPath(brand.slug)
      : `/products/${encodeURIComponent(product?.slug || slug)}`;
  const description = product
    ? buildProductDescription(product)
    : `Explore ${name || 'machinery'} specifications, images, and inquiry options at ${siteConfig.name}.`;

  const categoryName = product?.category?.name;
  const modelLabel = name && name.length < 15 && categoryName && !name.toLowerCase().includes(categoryName.toLowerCase())
    ? `${name} ${categoryName}` : name || 'Machinery';
  const brandedTitle = `${modelLabel.length < 12 ? modelLabel + ' Model Details' : modelLabel} | ${siteConfig.name}`;
  const compactModel = modelLabel.replace(/\bModel[- ](?=\d)/i, '');
  const ogImageUrl = product
    ? `/og/product/${encodeURIComponent(product.slug)}`
    : category
      ? `/og/catalog?category=${encodeURIComponent(category.slug)}`
      : brand
        ? `/og/catalog?brand=${encodeURIComponent(brand.slug)}`
        : '/og/page/products';

  return buildPageMetadata({
    title: brandedTitle.length > 60 && compactModel.length + ' Details'.length <= 60
      ? `${compactModel} Details` : brandedTitle,
    description: product && description.length < 80
      ? `${description.replace(/[.!?]$/, '')}. Ask Shiva Enterprise about this model's specifications, price and availability.`
      : description,
    path: canonicalPath,
    imageUrl: ogImageUrl,
    imageAlt: product?.title || name || siteConfig.name,
    ogTitle: product?.title || (name ? `${name} | ${siteConfig.name}` : undefined),
  }, await getRequestOrigin());
}

export default async function ProductDetailPage({ params }: PageProps) {
  const origin = await getRequestOrigin();
  const { slug } = await params;
  const catalog = await getCatalogSnapshot();
  if (!catalog.available) return <ProductCatalogUnavailable />;
  const product = await getProductBySlug(slug);
  if (!product) {
    const category = resolveCategoryByParam(catalog, slug);
    if (category) permanentRedirect(categoryPath(category.slug));
    const brand = resolveBrandByParam(catalog, getOrderedCatalogProducts(catalog), slug);
    if (brand) permanentRedirect(brandPath(brand.slug));
    notFound();
  }
  if (slug !== product.slug) permanentRedirect(`/products/${encodeURIComponent(product.slug)}`);
  const relatedProducts = catalog.products
    .filter(
      (item) =>
        item.id !== product.id && item.category?.id === product.category?.id,
    )
    .slice(0, 3);

  const productPath = `/products/${encodeURIComponent(product.slug)}`;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    { name: product.title, path: productPath },
  ], origin);

  const specProperties = (product.specSections ?? []).flatMap((section) =>
    section.fields.map((field) => ({
      '@type': 'PropertyValue',
      name: `${section.name}: ${field.key}`,
      value: field.value,
    })),
  );
  if (product.horsepower && !specProperties.some((prop) => /horse\s*power|\bhp\b/i.test(prop.name))) {
    specProperties.unshift({
      '@type': 'PropertyValue',
      name: 'Horsepower',
      value: formatHorsepowerLabel(product.horsepower),
    });
  }
  if (product.variant && !specProperties.some((prop) => /\bvariant\b/i.test(prop.name))) {
    specProperties.unshift({
      '@type': 'PropertyValue',
      name: 'Variant',
      value: product.variant,
    });
  }

  const brochure = await verifiedBrochure(product.specPdfUrl);
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: buildProductDescription(product),
    '@id': `${origin}${productPath}#product`,
    mainEntityOfPage: `${origin}${productPath}`,
    subjectOf: brochure ? {
      '@type': 'DigitalDocument',
      name: product.title + ' specification sheet',
      url: brochure,
    } : undefined,
    model: product.series?.name || product.variant || undefined,
    color: product.colours?.length ? product.colours : undefined,
    image: product.images.length ? product.images.map((image) => image.url) : undefined,
    category: product.category?.name,
    brand: product.brand
      ? { '@type': 'Brand', name: product.brand.name }
      : undefined,
    url: `${origin}${productPath}`,
    ...(specProperties.length ? { additionalProperty: specProperties } : {}),
  };

  return (
    <>
      <JsonLd data={[breadcrumbSchema, productSchema]} />
      <ProductDetailView
        key={product.id}
        origin={origin}
        product={product}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
