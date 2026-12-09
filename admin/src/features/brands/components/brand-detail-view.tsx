'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { brandByIdOptions } from '../api/queries';

export function BrandDetailView({ brandId }: { brandId: string }) {
  const { data } = useSuspenseQuery(brandByIdOptions(brandId));

  if (!data) {
    notFound();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{data.name}</CardTitle>
      </CardHeader>
      <CardContent className='space-y-6'>
        {data.logoUrl && (
          <div className='relative h-48 rounded-md'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.logoUrl}
              alt={data.name}
              className='h-48 w-auto rounded-md object-contain'
            />
          </div>
        )}

        <div className='flex justify-between gap-4 text-sm'>
          <span className='text-muted-foreground'>Slug</span>
          <span className='text-right font-medium'>{data.slug}</span>
        </div>

        {data.categories.length > 0 && (
          <div className='space-y-2'>
            <p className='text-muted-foreground text-sm'>Categories</p>
            <div className='flex flex-wrap gap-2'>
              {data.categories.map((s) => (
                <Badge key={s.id} variant='outline'>
                  {s.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
