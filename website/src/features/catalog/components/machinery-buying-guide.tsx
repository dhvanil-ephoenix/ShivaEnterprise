'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/language-context';
import type { DetailedProduct } from '@/types/machinery';

const familyNotes: Record<string, string> = {
  tractor: 'tractor',
  excavator: 'excavator',
  'backhoe-loader': 'loader',
  'wheel-loader': 'loader',
  'road-rollar-compactor': 'road',
  harvestor: 'field',
  implement: 'field',
  'rice-transplanter': 'field',
  tiller: 'field',
};

interface GuideProps {
  name: string;
  kind: 'overview' | 'models' | 'brand' | 'product';
  family?: string;
  products: readonly DetailedProduct[];
}

export function MachineryBuyingGuide({ name, kind, family, products }: GuideProps) {
  const { t } = useLanguage();
  const note = familyNotes[family ?? ''] ?? 'general';
  return (
    <div className="description-copy type-description mt-6 max-w-prose space-y-3">
      <p>{t('buyingGuide.' + kind, { name })}</p>
      {kind !== 'product' && products.length > 0 && (
        <p>{t('buyingGuide.listed')}{': '}{products.slice(0, 3).map((product, index) => {
          const spec = product.specSections?.flatMap(section => section.fields)
            .find(field => field.key.trim() && field.value.trim());
          return <span key={product.id}>
            {index > 0 && '; '}
            <Link href={'/products/' + encodeURIComponent(product.slug)}>{product.title}</Link>
            {spec && ` (${spec.key}: ${spec.value})`}
          </span>;
        })}.</p>
      )}
      <p>{t('buyingGuide.' + note)}</p>
      {!products.length && <p>{t('buyingGuide.empty')}</p>}
      <p>{t('buyingGuide.quote')}</p>
    </div>
  );
}
