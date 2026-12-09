'use client';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { CatalogPublication } from '@/features/catalog-publication';
import { productByIdOptions } from '../api/queries';

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className='flex justify-between gap-4 text-sm'>
      <span className='text-muted-foreground'>{label}</span>
      <span className='text-right font-medium'>{value}</span>
    </div>
  );
}

export function ProductEditLink({ productId }: { productId: string }) {
  const { data } = useQuery(productByIdOptions(productId, true));
  if (!data || data.sharedFromOrganization) return null;
  return (
    <Link href={`/dashboard/product/${productId}`} className={buttonVariants()}>
      <Icons.edit className='mr-2 h-4 w-4' /> Edit
    </Link>
  );
}

export function ProductDetailView({ productId }: { productId: string }) {
  const { data } = useSuspenseQuery(productByIdOptions(productId, true));

  if (!data) {
    notFound();
  }

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <div className='flex items-center gap-3'>
            <CardTitle>{data.title}</CardTitle>
            <CatalogPublication entity='product' id={data.id} name={data.title} live={data.isPublished}
              disabled={data.canSetPublication === false} />
          </div>
        </CardHeader>
        <CardContent className='space-y-6'>
          {data.images.length > 0 && (
            <div className='flex flex-wrap gap-3'>
              {data.images.map((img) => (
                <div key={img.id} className='relative h-48 rounded-md'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={data.title}
                    className='h-48 w-auto rounded-md object-contain'
                  />
                </div>
              ))}
            </div>
          )}

          <div className='grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2'>
            <InfoRow label='Category' value={data.category.name} />
            <InfoRow label='Brand' value={data.brand?.name} />
            <InfoRow label='Series' value={data.series?.name} />
            <InfoRow label='Variant' value={data.variant} />
            <InfoRow label='Horsepower' value={data.horsepower} />
            <InfoRow label='Slug' value={data.slug} />
          </div>

          {data.colours.length > 0 && (
            <div className='space-y-2'>
              <p className='text-muted-foreground text-sm'>Colours</p>
              <div className='flex flex-wrap gap-2'>
                {data.colours.map((colour) => (
                  <Badge key={colour} variant='outline'>
                    {colour}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {data.descriptionIntro && (
            <div className='space-y-2'>
              <p className='text-muted-foreground text-sm'>Description</p>
              <p className='text-sm'>{data.descriptionIntro}</p>
            </div>
          )}

          {data.specPdfUrl && (
            <a
              href={data.specPdfUrl}
              target='_blank'
              rel='noreferrer'
              className='text-primary inline-flex items-center gap-1 text-sm hover:underline'
            >
              <Icons.fileTypePdf className='h-4 w-4' />
              View spec sheet
            </a>
          )}
        </CardContent>
      </Card>

      {data.specSections.map((section) => (
        <Card key={section.name}>
          <CardHeader>
            <CardTitle className='text-base'>{section.name}</CardTitle>
          </CardHeader>
          <CardContent className='space-y-2'>
            {section.fields.map((field) => (
              <InfoRow key={field.key} label={field.key} value={field.value} />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
