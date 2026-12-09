'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { productsQueryOptions } from '../../api/queries';
import { columns } from './columns';
import { categoryOptionsQueryOptions } from '@/features/categories/api/queries';
import { brandsQueryOptions } from '@/features/brands/api/queries';
import { CatalogFilter } from '@/components/forms/catalog-filter';
import { ProductHotToggleProvider } from './product-hot-toggle';

export function ProductTable() {
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(20),
    title: parseAsString,
    status: parseAsString,
    category: parseAsString,
    brand: parseAsString
  });

  const filters = {
    page: params.page,
    limit: params.perPage,
    ...(params.status && { isPublished: params.status === 'live' }),
    ...(params.category && { categoryId: params.category }),
    ...(params.brand && { brandId: params.brand }),
    ...(params.title && { search: params.title })
  };

  // Successful catalog mutations invalidate these queries, so polling every
  // three seconds only adds database traffic without improving local updates.
  const { data } = useSuspenseQuery(productsQueryOptions(filters));
  const categories = useQuery(categoryOptionsQueryOptions());
  const brands = useQuery(brandsQueryOptions());

  const pageCount = Math.ceil(data.totalCount / params.perPage);

  const { table } = useDataTable({
    data: data.items,
    rowCount: data.totalCount,
    columns,
    pageCount,
    shallow: true,
    debounceMs: 500,
    initialState: {
      columnPinning: { right: ['actions'] }
    }
  });

  return (
    <ProductHotToggleProvider>
      <DataTable table={table}>
        <DataTableToolbar table={table}>
          <CatalogFilter label='Visibility' value={params.status ?? ''} onChange={value => void setParams({ status: value || null, page: 1 })}
            options={[{ value: '', label: 'All visibility' }, { value: 'live', label: 'Live' }, { value: 'draft', label: 'Draft' }]} />
          <CatalogFilter label='Category' value={params.category ?? ''} onChange={value => void setParams({ category: value || null, brand: null, page: 1 })}
            options={[{ value: '', label: 'All categories' }, ...(categories.data ?? []).map(row => ({ value: row.id, label: row.name }))]} />
          <CatalogFilter label='Brand' value={params.brand ?? ''} onChange={value => void setParams({ brand: value || null, page: 1 })}
            options={[{ value: '', label: 'All brands' }, ...(brands.data ?? []).filter(brand => !params.category || brand.categories.some(category => category.id === params.category)).map(row => ({ value: row.id, label: row.name }))]} />
        </DataTableToolbar>
      </DataTable>
    </ProductHotToggleProvider>
  );
}
