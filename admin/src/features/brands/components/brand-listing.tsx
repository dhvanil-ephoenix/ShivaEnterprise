import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { searchParamsCache } from '@/lib/searchparams';
import { getBrandListServer } from '../api/service';
import { brandKeys } from '../api/queries';
import { BrandTable } from './brand-tables';

export default async function BrandListingPage() {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = searchParamsCache.get('perPage');

  const filters = {
    page,
    limit: pageLimit,
    ...(search && { search })
  };

  const queryClient = getQueryClient();
  await prefetchForHydration(queryClient.prefetchQuery({
    queryKey: brandKeys.list(filters),
    queryFn: () => getBrandListServer(filters)
  }));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BrandTable />
    </HydrationBoundary>
  );
}
