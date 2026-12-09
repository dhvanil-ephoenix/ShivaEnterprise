import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import type { RecentProduct } from '../api/types';

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months === 1) return '1 month ago';
  if (months < 12) return `${months} months ago`;
  const years = Math.floor(months / 12);
  return years === 1 ? '1 year ago' : `${years} years ago`;
}

export function RecentSales({ products }: { products: RecentProduct[] }) {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Recently Added Products</CardTitle>
        <CardDescription>The last {products.length} products added to the catalog.</CardDescription>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <p className='text-muted-foreground text-sm'>No products yet.</p>
        ) : (
          <div className='space-y-6'>
            {products.map((product) => (
              <div key={product.id} className='flex items-center justify-between gap-4'>
                <div className='space-y-1'>
                  <p className='text-sm leading-none font-medium'>{product.title}</p>
                  <p className='text-muted-foreground text-sm'>
                    {product.category.name}
                    {product.brand ? ` · ${product.brand.name}` : ''}
                  </p>
                  {product.sharedFromOrganization && (
                    <p className='text-muted-foreground text-xs'>
                      Shared from {product.sharedFromOrganization}
                    </p>
                  )}
                </div>
                <div className='text-muted-foreground shrink-0 text-sm'>
                  {timeAgo(product.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
