import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { searchParamsCache } from '@/lib/searchparams';
import { getProductsServer } from '../api/service';
import { productKeys } from '../api/queries';
import { ProductTable } from './product-tables';

export default async function ProductListingPage() {
  const page = searchParamsCache.get('page');
  const pageLimit = searchParamsCache.get('perPage');
  const title = searchParamsCache.get('title');
  const status = searchParamsCache.get('status');
  const category = searchParamsCache.get('category');
  const brand = searchParamsCache.get('brand');

  const filters = {
    page,
    limit: pageLimit,
    ...(status && { isPublished: status === 'live' }),
    ...(category && { categoryId: category }),
    ...(brand && { brandId: brand }),
    ...(title && { search: title })
  };

  const queryClient = getQueryClient();

  await prefetchForHydration(queryClient.prefetchQuery({
    queryKey: productKeys.list(filters),
    queryFn: () => getProductsServer(filters)
  }));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductTable />
    </HydrationBoundary>
  );
}
