import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { getBrandByIdServer } from '@/features/brands/api/service';
import { brandKeys } from '@/features/brands/api/queries';
import PageContainer from '@/components/layout/page-container';
import BrandViewPage from '@/features/brands/components/brand-view-page';

export const metadata = {
  title: 'Dashboard : Brand View'
};

type PageProps = { params: Promise<{ brandId: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  const queryClient = getQueryClient();
  const isNew = params.brandId === 'new';

  if (!isNew) {
    await prefetchForHydration(queryClient.prefetchQuery({
      queryKey: brandKeys.detail(params.brandId),
      queryFn: () => getBrandByIdServer(params.brandId)
    }));
  }

  return (
    <PageContainer
      pageTitle={isNew ? 'Create New Brand' : 'Edit Brand'}
      pageDescription={isNew ? 'Add a new brand to the catalog.' : 'Update this brand’s details.'}
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <BrandViewPage brandId={params.brandId} />
      </HydrationBoundary>
    </PageContainer>
  );
}
