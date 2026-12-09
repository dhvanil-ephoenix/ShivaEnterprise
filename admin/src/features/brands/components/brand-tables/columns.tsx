'use client';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Brand } from '../../api/types';
import { Column, ColumnDef } from '@tanstack/react-table';
import { Icons } from '@/components/icons';
import { CellAction } from './cell-action';
import { CatalogPublication } from '@/features/catalog-publication';

export const columns: ColumnDef<Brand>[] = [
  {
    id: 'logo',
    header: 'LOGO',
    cell: ({ row }) => {
      const logoUrl = row.original.logoUrl;
      return (
        <div className='relative h-10 rounded-md'>
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={row.original.name}
              className='h-10 w-auto rounded-md object-contain'
            />
          )}
        </div>
      );
    }
  },
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<Brand, unknown> }) => (
      <DataTableColumnHeader column={column} title='Name' />
    ),
    cell: ({ cell, row }) => (
      <div className='space-y-1'>
        <div className='font-medium'>{cell.getValue<Brand['name']>()}</div>
        {row.original.sharedFromOrganization && (
          <div className='text-muted-foreground text-xs'>Shared from {row.original.sharedFromOrganization}</div>
        )}
      </div>
    ),
    meta: {
      label: 'Name',
      placeholder: 'Search brands...',
      variant: 'text',
      icon: Icons.text
    },
    enableColumnFilter: true
  },
  {
    id: 'categories',
    header: 'CATEGORIES',
    cell: ({ row }) => (
      <div className='flex flex-wrap gap-1'>
        {row.original.categories.map((s) => (
          <Badge key={s.id} variant='outline'>
            {s.name}
          </Badge>
        ))}
      </div>
    )
  },
  {
    id: 'publication',
    header: 'VISIBILITY',
    cell: ({ row }) => (
      <CatalogPublication entity='brand' id={row.original.id} name={row.original.name}
        live={row.original.isPublished} disabled={row.original.canSetPublication === false} />
    )
  },
  {
    id: 'actions',
    cell: ({ row }) => row.original.sharedFromOrganization ? null : <CellAction data={row.original} />
  }
];
