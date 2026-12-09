import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient, prefetchForHydration } from '@/lib/query-client';
import { getCategoryByIdServer } from '@/features/categories/api/service';
import { categoryKeys } from '@/features/categories/api/queries';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { CategoryDetailView } from '@/features/categories/components/category-detail-view';

export const metadata = {
  title: 'Dashboard : Category View'
};

type PageProps = { params: Promise<{ categoryId: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  const queryClient = getQueryClient();

  await prefetchForHydration(queryClient.prefetchQuery({
    queryKey: categoryKeys.detail(params.categoryId),
    queryFn: () => getCategoryByIdServer(params.categoryId)
  }));

  return (
    <PageContainer
      pageTitle='Category Details'
      pageDescription='View this category’s full details.'
      pageHeaderAction={
        <Link href='/dashboard/categories' className={buttonVariants({ variant: 'outline' })}>
          <Icons.chevronLeft className='mr-2 h-4 w-4' /> Back to Categories
        </Link>
      }
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <CategoryDetailView categoryId={params.categoryId} />
      </HydrationBoundary>
    </PageContainer>
  );
}
