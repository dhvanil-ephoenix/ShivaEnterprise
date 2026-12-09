import PageContainer from '@/components/layout/page-container';
import BrandListingPage from '@/features/brands/components/brand-listing';
import { buttonVariants } from '@/components/ui/button';
import { searchParamsCache } from '@/lib/searchparams';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { SearchParams } from 'nuqs/server';

export const metadata = {
  title: 'Dashboard: Brands'
};

type pageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: pageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Brands'
      pageDescription='Manage manufacturers and their model series.'
      pageHeaderAction={
        <Link href='/dashboard/brands/new' className={cn(buttonVariants(), 'text-xs md:text-sm')}>
          <Icons.add className='mr-2 h-4 w-4' /> Add New
        </Link>
      }
    >
      <BrandListingPage />
    </PageContainer>
  );
}
