import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { searchParamsCache } from '@/lib/searchparams';
import { getCategoryListServer } from '../api/service';
import { categoryKeys } from '../api/queries';
import { CategoryTable } from './category-tables';

export default async function CategoryListingPage() {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = searchParamsCache.get('perPage');
  const status = searchParamsCache.get('status');

  const filters = {
    page,
    limit: pageLimit,
    ...(status && { isPublished: status === 'live' }),
    ...(search && { search })
  };

  const queryClient = getQueryClient();
  await prefetchForHydration(queryClient.prefetchQuery({
    queryKey: categoryKeys.list(filters),
    queryFn: () => getCategoryListServer(filters)
  }));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CategoryTable />
    </HydrationBoundary>
  );
}
