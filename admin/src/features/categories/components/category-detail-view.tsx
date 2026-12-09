'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { brandsQueryOptions } from '@/features/brands/api/queries';
import { categoryByIdOptions } from '../api/queries';

export function CategoryDetailView({ categoryId }: { categoryId: string }) {
  const { data } = useSuspenseQuery(categoryByIdOptions(categoryId));

  const { data: brands } = useSuspenseQuery(brandsQueryOptions());
  const assigned = brands.filter(brand => brand.categories.some(category => category.id === categoryId));

  if (!data) {
    notFound();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{data.name}</CardTitle>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2'>
          <div className='flex justify-between gap-4 text-sm'>
            <span className='text-muted-foreground'>Slug</span>
            <span className='text-right font-medium'>{data.slug}</span>
          </div>
          <div className='flex justify-between gap-4 text-sm'>
            <span className='text-muted-foreground'>Products</span>
            <span className='text-right font-medium'>{data.productCount}</span>
          </div>
          <div className='flex justify-between gap-4 text-sm'>
            <span className='text-muted-foreground'>Sort Order</span>
            <span className='text-right font-medium'>{data.sortOrder}</span>
          </div>
        </div>
        <div className='space-y-1'>
          <p className='text-muted-foreground text-sm'>Description</p>
          <p className='text-sm'>{data.description || '—'}</p>
        </div>
        <div className='space-y-2'>
          <p className='text-muted-foreground text-sm'>Brands</p>
          <div className='flex flex-wrap gap-2'>
            {assigned.map(brand => (
              <Link key={brand.id} href={`/dashboard/brands/${brand.id}/view`}>
                <Badge variant='outline'>{brand.name}</Badge>
              </Link>
            ))}
            {!assigned.length && <span className='text-sm'>No brands assigned yet.</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
