'use client';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Product } from '../../api/types';
import { Column, ColumnDef } from '@tanstack/react-table';
import { Icons } from '@/components/icons';
import { CellAction } from './cell-action';
import { CatalogPublication } from '@/features/catalog-publication';
import { CategoryOrder } from '@/features/categories/components/category-order';
import { ProductHotToggle } from './product-hot-toggle';

export const columns: ColumnDef<Product>[] = [
  {
    id: 'hot',
    header: 'HOT',
    enableHiding: false,
    cell: ({ row }) => <ProductHotToggle key={row.original.id} product={row.original} />
  },
  {
    id: 'image',
    header: 'IMAGE',
    cell: ({ row }) => {
      const image = row.original.images[0];
      return (
        <div className='relative h-12 rounded-lg'>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt={row.original.title}
              className='h-10 w-auto rounded-lg object-contain'
            />
          )}
        </div>
      );
    }
  },
  {
    id: 'title',
    accessorKey: 'title',
    header: ({ column }: { column: Column<Product, unknown> }) => (
      <DataTableColumnHeader column={column} title='Title' />
    ),
    cell: ({ cell, row }) => (
      <div className='space-y-1'>
        <div className='font-medium'>{cell.getValue<Product['title']>()}</div>
        {row.original.sharedFromOrganization && (
          <div className='text-muted-foreground text-xs'>Shared from {row.original.sharedFromOrganization}</div>
        )}
      </div>
    ),
    meta: {
      label: 'Title',
      placeholder: 'Search products...',
      variant: 'text',
      icon: Icons.text
    },
    enableColumnFilter: true
  },
  {
    id: 'category',
    header: 'CATEGORY',
    cell: ({ row }) => <Badge variant='outline'>{row.original.category.name}</Badge>
  },
  {
    id: 'brand',
    header: 'BRAND',
    cell: ({ row }) => row.original.brand?.name ?? '—'
  },
  {
    id: 'series',
    header: 'SERIES',
    cell: ({ row }) => row.original.series?.name ?? '—'
  },
  {
    id: 'horsepower',
    header: 'HP',
    cell: ({ row }) => row.original.horsepower ?? '—'
  },
  {
    id: 'order',
    header: 'ORDER',
    cell: ({ row }) => row.original.sharedFromOrganization
      ? row.original.sortOrder
      : <CategoryOrder key={`${row.original.id}-${row.original.sortOrder}`} entity='product'
          id={row.original.id} name={row.original.title} order={row.original.sortOrder} />
  },
  {
    id: 'publication',
    header: 'VISIBILITY',
    cell: ({ row }) => (
      <CatalogPublication entity='product' id={row.original.id} name={row.original.title}
        live={row.original.isPublished} disabled={row.original.canSetPublication === false} />
    )
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />
  }
];
