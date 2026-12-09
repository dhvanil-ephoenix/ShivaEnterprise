import PageContainer from '@/components/layout/page-container';
import BlogManager from '@/features/blog/components/blog-manager';

export default function BlogPage() {
  return (
    <PageContainer pageTitle='Blog'>
      <BlogManager />
    </PageContainer>
  );
}
