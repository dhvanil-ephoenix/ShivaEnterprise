'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Category } from '../../api/types';
import { Column, ColumnDef } from '@tanstack/react-table';
import { Icons } from '@/components/icons';
import { CellAction } from './cell-action';
import Link from 'next/link';
import { CatalogPublication } from '@/features/catalog-publication';
import { CategoryOrder } from '../category-order';

export const columns: ColumnDef<Category>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<Category, unknown> }) => (
      <DataTableColumnHeader column={column} title='Category' />
    ),
    cell: ({ row }) => <Link href={`/dashboard/categories/${row.original.id}`} className='font-medium hover:underline'>{row.original.name}</Link>,
    meta: {
      label: 'Name',
      placeholder: 'Search categories...',
      variant: 'text',
      icon: Icons.text
    },
    enableColumnFilter: true
  },
  {
    id: 'order',
    header: 'ORDER',
    cell: ({ row }) => <CategoryOrder key={`${row.original.id}-${row.original.sortOrder}`} id={row.original.id} name={row.original.name} order={row.original.sortOrder} />
  },
  {
    id: 'publication',
    header: 'VISIBILITY',
    cell: ({ row }) => <CatalogPublication entity='category' id={row.original.id} name={row.original.name} live={row.original.isPublished} />
  },
  {
    id: 'products',
    header: 'PRODUCTS',
    cell: ({ row }) => row.original.productCount
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />
  }
];
