import { queryOptions } from '@tanstack/react-query';
import {
  getCategoryById,
  getCategoryByIdServer,
  getCategoryList,
  getCategoryListServer,
  getCategoryOptions,
  getCategorySharingOptions
} from './service';
import type { Category, CategoryFilters } from './types';

export type { Category };

export const categoryKeys = {
  all: ['categories'] as const,
  list: (filters: CategoryFilters) => [...categoryKeys.all, 'list', filters] as const,
  detail: (id: string) => [...categoryKeys.all, 'detail', id] as const,
  sharing: (id?: string) => [...categoryKeys.all, 'sharing', id ?? 'new'] as const
};

export const categoryOptionsQueryOptions = () =>
  queryOptions({ queryKey: [...categoryKeys.all, 'options'], queryFn: getCategoryOptions });

export const categoryListQueryOptions = (filters: CategoryFilters) =>
  queryOptions({
    queryKey: categoryKeys.list(filters),
    queryFn: () => typeof window === 'undefined'
      ? getCategoryListServer(filters)
      : getCategoryList(filters)
  });

export const categoryByIdOptions = (id: string) =>
  queryOptions({
    queryKey: categoryKeys.detail(id),
    queryFn: () => typeof window === 'undefined'
      ? getCategoryByIdServer(id)
      : getCategoryById(id)
  });

export const categorySharingOptionsQueryOptions = (id?: string) =>
  queryOptions({
    queryKey: categoryKeys.sharing(id),
    queryFn: () => getCategorySharingOptions(id)
  });
