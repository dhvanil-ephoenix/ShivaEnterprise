import PageContainer from '@/components/layout/page-container';
import CategoryListingPage from '@/features/categories/components/category-listing';
import { CategoryFormSheetTrigger } from '@/features/categories/components/category-form-sheet';
import { searchParamsCache } from '@/lib/searchparams';
import { SearchParams } from 'nuqs/server';

export const metadata = {
  title: 'Dashboard: Categories'
};

type pageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: pageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Categories'
      pageDescription='Set the display order starting at 1. Lower numbers appear first in the catalog.'
      pageHeaderAction={<CategoryFormSheetTrigger />}
    >
      <CategoryListingPage />
    </PageContainer>
  );
}
