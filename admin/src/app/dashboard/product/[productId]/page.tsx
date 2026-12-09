import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { getProductByIdServer } from '@/features/products/api/service';
import { productKeys } from '@/features/products/api/queries';
import PageContainer from '@/components/layout/page-container';
import ProductViewPage from '@/features/products/components/product-view-page';

export const metadata = {
  title: 'Dashboard : Product View'
};

type PageProps = { params: Promise<{ productId: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  const queryClient = getQueryClient();
  const isNew = params.productId === 'new';

  if (!isNew) {
    await prefetchForHydration(queryClient.prefetchQuery({
      queryKey: productKeys.detail(params.productId),
      queryFn: () => getProductByIdServer(params.productId)
    }));
  }

  return (
    <PageContainer
      pageTitle={isNew ? 'Create New Product' : 'Edit Product'}
      pageDescription={
        isNew ? 'Add a new product to the catalog.' : 'Update this product’s details.'
      }
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProductViewPage productId={params.productId} />
      </HydrationBoundary>
    </PageContainer>
  );
}
