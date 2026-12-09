import { queryOptions } from '@tanstack/react-query';
import {
  getBrands,
  getBrandsServer,
  getBrandById,
  getBrandByIdServer,
  getBrandList,
  getBrandListServer
} from './service';
import type { Brand, BrandFilters } from './types';

export type { Brand };

export const brandKeys = {
  all: ['brands'] as const,
  detail: (id: string) => [...brandKeys.all, 'detail', id] as const,
  list: (filters: BrandFilters) => [...brandKeys.all, 'list', filters] as const
};

export const brandsQueryOptions = () =>
  queryOptions({
    queryKey: brandKeys.all,
    queryFn: () => typeof window === 'undefined' ? getBrandsServer() : getBrands()
  });

export const brandListQueryOptions = (filters: BrandFilters) =>
  queryOptions({
    queryKey: brandKeys.list(filters),
    queryFn: () => typeof window === 'undefined'
      ? getBrandListServer(filters)
      : getBrandList(filters)
  });

export const brandByIdOptions = (id: string) =>
  queryOptions({
    queryKey: brandKeys.detail(id),
    queryFn: () => typeof window === 'undefined' ? getBrandByIdServer(id) : getBrandById(id)
  });
