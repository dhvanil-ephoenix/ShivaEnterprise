'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import { useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { categoryListQueryOptions } from '../../api/queries';
import { columns } from './columns';
import { CatalogFilter } from '@/components/forms/catalog-filter';

export function CategoryTable() {
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(20),
    name: parseAsString,
    status: parseAsString,
  });

  const filters = {
    page: params.page,
    limit: params.perPage,
    ...(params.status && { isPublished: params.status === 'live' }),
    ...(params.name && { search: params.name })
  };

  const { data } = useSuspenseQuery(categoryListQueryOptions(filters));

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
    <DataTable table={table}>
      <DataTableToolbar table={table}>
        <CatalogFilter label='Visibility' value={params.status ?? ''} onChange={value => void setParams({ status: value || null, page: 1 })}
          options={[{ value: '', label: 'All visibility' }, { value: 'live', label: 'Live' }, { value: 'draft', label: 'Draft' }]} />
      </DataTableToolbar>
    </DataTable>
  );
}
