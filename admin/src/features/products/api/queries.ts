import { queryOptions } from '@tanstack/react-query';
import {
  getProducts,
  getProductsServer,
  getProductById,
  getProductByIdServer,
  getHotProducts
} from './service';
import type { Product, ProductFilters } from './types';

export type { Product };

export const productKeys = {
  all: ['products'] as const,
  list: (filters: ProductFilters) => [...productKeys.all, 'list', filters] as const,
  detail: (id: string, includeShared = false) => [...productKeys.all, 'detail', id, includeShared] as const
};

export const productsQueryOptions = (filters: ProductFilters) =>
  queryOptions({
    queryKey: productKeys.list(filters),
    queryFn: () => typeof window === 'undefined' ? getProductsServer(filters) : getProducts(filters)
  });

export const productByIdOptions = (id: string, includeShared = false) =>
  queryOptions({
    queryKey: productKeys.detail(id, includeShared),
    queryFn: () => typeof window === 'undefined' ? getProductByIdServer(id, includeShared) : getProductById(id, includeShared)
  });

export const hotProductsQueryOptions = queryOptions({
  queryKey: [...productKeys.all, 'hot'] as const,
  queryFn: getHotProducts,
  staleTime: 60 * 1000
});
