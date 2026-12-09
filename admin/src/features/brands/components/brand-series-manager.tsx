'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldLabel } from '@/components/ui/field';
import { Icons } from '@/components/icons';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createSeriesMutation, deleteSeriesMutation } from '@/features/series/api/mutations';
import type { Series } from '../api/types';

export function BrandSeriesManager({ brandId, series }: { brandId: string; series: Series[] }) {
  const [name, setName] = useState('');

  const createMutation = useMutation({
    ...createSeriesMutation,
    onSuccess: (...args) => {
      createSeriesMutation.onSuccess?.(...args);
      setName('');
    },
    onError: () => toast.error("Couldn't add series — it may already exist for this brand.")
  });

  const deleteMutation = useMutation({
    ...deleteSeriesMutation,
    onError: () => toast.error("Couldn't remove series — it may still have products.")
  });

  return (
    <div className='space-y-2'>
      <FieldLabel>Series</FieldLabel>
      <div className='flex gap-2'>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && name.trim()) {
              e.preventDefault();
              createMutation.mutate({ brandId, name: name.trim() });
            }
          }}
          placeholder='e.g. NeoStar'
          aria-label='New series name'
        />
        <Button
          type='button'
          variant='secondary'
          disabled={!name.trim() || createMutation.isPending}
          onClick={() => createMutation.mutate({ brandId, name: name.trim() })}
        >
          Add
        </Button>
      </div>
      {series.length > 0 && (
        <div className='flex flex-wrap gap-2'>
          {series.map((s) => (
            <Badge key={s.id} variant='secondary' className='gap-1'>
              {s.name}
              <button
                type='button'
                onClick={() => deleteMutation.mutate(s.id)}
                aria-label={`Remove ${s.name}`}
                className='hover:text-destructive ml-0.5'
              >
                <Icons.close className='h-3 w-3' />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
