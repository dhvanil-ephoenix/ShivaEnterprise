import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { getBrandByIdServer } from '@/features/brands/api/service';
import { brandKeys } from '@/features/brands/api/queries';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { BrandDetailView } from '@/features/brands/components/brand-detail-view';

export const metadata = {
  title: 'Dashboard : Brand View'
};

type PageProps = { params: Promise<{ brandId: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  const queryClient = getQueryClient();

  await prefetchForHydration(queryClient.prefetchQuery({
    queryKey: brandKeys.detail(params.brandId),
    queryFn: () => getBrandByIdServer(params.brandId)
  }));

  return (
    <PageContainer
      pageTitle='Brand Details'
      pageDescription='View this brand’s full details.'
      pageHeaderAction={
        <Link href={`/dashboard/brands/${params.brandId}`} className={buttonVariants()}>
          <Icons.edit className='mr-2 h-4 w-4' /> Edit
        </Link>
      }
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <BrandDetailView brandId={params.brandId} />
      </HydrationBoundary>
    </PageContainer>
  );
}
