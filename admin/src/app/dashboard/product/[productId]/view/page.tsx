import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { getProductByIdServer } from '@/features/products/api/service';
import { productKeys } from '@/features/products/api/queries';
import PageContainer from '@/components/layout/page-container';
import { ProductDetailView, ProductEditLink } from '@/features/products/components/product-detail-view';

export const metadata = {
  title: 'Dashboard : Product View'
};

type PageProps = { params: Promise<{ productId: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  const queryClient = getQueryClient();

  await prefetchForHydration(queryClient.prefetchQuery({
    queryKey: productKeys.detail(params.productId, true),
    queryFn: () => getProductByIdServer(params.productId, true)
  }));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PageContainer
        pageTitle='Product Details'
        pageDescription='View this product’s full details.'
        pageHeaderAction={<ProductEditLink productId={params.productId} />}
      >
        <ProductDetailView productId={params.productId} />
      </PageContainer>
    </HydrationBoundary>
  );
}
