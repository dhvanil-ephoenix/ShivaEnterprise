'use client';

import { useLanguage } from '@/context/language-context';

interface CatalogEmptyStateProps {
  available: boolean;
  compact?: boolean;
}

export function CatalogEmptyState({ available, compact = false }: CatalogEmptyStateProps) {
  const { t } = useLanguage();

  return (
    <div
      role="status"
      className={`w-full rounded-2xl border border-slate-200 bg-slate-50 text-center ${compact ? 'site-card-padding-compact' : 'site-card-padding'}`}
    >
      <p className="text-lg font-semibold text-slate-900">
        {available ? t('common.catalog_empty_title') : t('common.catalog_offline_title')}
      </p>
      <p className="mt-2 type-compact-description text-slate-600">
        {available ? t('common.catalog_empty_desc') : t('common.catalog_offline_desc')}
      </p>
    </div>
  );
}
