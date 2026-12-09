'use client';

import { useState } from 'react';
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { graphqlClient } from '@/lib/graphql-client';
import { ClientError } from 'graphql-request';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { categoryKeys, categoryOptionsQueryOptions } from '../api/queries';
import { moveCategory } from '../api/service';

const moveKey = [...categoryKeys.all, 'move'] as const;

function getCategoryMoveErrorMessage(error: unknown) {
  if (error instanceof ClientError) {
    const messages = error.response.errors?.map(({ message }) => message).filter(Boolean);
    if (messages?.length) return messages.join('. ');
    if (error.response.status) return `The catalog request failed with status ${error.response.status}.`;
  }
  if (error instanceof Error && error.message) return error.message;
  return 'The catalog service could not save this category move.';
}

function CategoryMoveButtons({ id, name, disabled }: { id: string; name: string; disabled: boolean }) {
  const client = useQueryClient();
  const { data: categories = [] } = useQuery(categoryOptionsQueryOptions());
  const moving = useIsMutating({ mutationKey: moveKey }) > 0;
  const move = useMutation({
    mutationKey: moveKey,
    mutationFn: moveCategory,
    onSuccess: async (moved) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: categoryKeys.all }),
        client.invalidateQueries({ queryKey: ['products'] })
      ]);
      if (moved) toast.success('Category order saved');
      else toast.info('The category order changed. The list has been refreshed.');
    },
    onError: (error) => toast.error('Could not move the category.', {
      description: getCategoryMoveErrorMessage(error)
    })
  });
  const index = categories.findIndex(category => category.id === id);
  const previous = categories[index - 1];
  const next = index >= 0 ? categories[index + 1] : undefined;
  return <>
    <Button type='button' size='icon-sm' variant='outline' title='Move up' aria-label={`Move ${name} up`}
      disabled={disabled || moving || !previous}
      onClick={() => previous && move.mutate({ earlierId: previous.id, laterId: id })}>
      <Icons.chevronUp aria-hidden='true' />
    </Button>
    <Button type='button' size='icon-sm' variant='outline' title='Move down' aria-label={`Move ${name} down`}
      disabled={disabled || moving || !next}
      onClick={() => next && move.mutate({ earlierId: id, laterId: next.id })}>
      <Icons.chevronDown aria-hidden='true' />
    </Button>
  </>;
}

export function CategoryOrder({ id, name, order, entity = 'category' }: { id: string; name: string; order: number; entity?: 'category' | 'product' }) {
  const [value, setValue] = useState(String(order));
  const [conflict, setConflict] = useState<string | null>(null);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (next: number) => graphqlClient.request(
      `mutation SetOrder($id: String!, $order: Int!) { ${entity === 'category' ? 'setCategoryOrder' : 'setProductOrder'}(id: $id, order: $order) }`,
      { id, order: next }
    ),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: [entity === 'category' ? 'categories' : 'products'] }),
        ...(entity === 'category' ? [client.invalidateQueries({ queryKey: ['products'] })] : [])
      ]);
      toast.success(entity === 'category' ? 'Category order saved' : 'Product order saved');
    },
    onError: (error) => {
      const message = error instanceof ClientError
        ? error.response.errors?.find(item => item.message.startsWith('ORDER_TAKEN:'))?.message
        : undefined;
      if (message) setConflict(message.slice('ORDER_TAKEN:'.length));
      else toast.error('Could not save the order. Please try again.');
    }
  });
  const valid = /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
  return <div className='flex items-center gap-2'>
    <Input type='number' min={1} max={2147483647} step={1} className='w-20'
      aria-label={`Order for ${name}`} value={value} onChange={event => setValue(event.target.value)} />
    <Button type='button' size='sm' variant='outline' disabled={!valid || Number(value) === order || mutation.isPending}
      onClick={() => mutation.mutate(Number(value))}>Save</Button>
    {entity === 'category' && <CategoryMoveButtons id={id} name={name} disabled={mutation.isPending} />}
    <Dialog open={conflict !== null} onOpenChange={open => { if (!open) setConflict(null); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Order number already in use</DialogTitle>
          <DialogDescription>
            Order {value} is already assigned to “{conflict}” in this {entity === 'category' ? 'catalog' : 'category'}.
            Change its order first, or choose a different number for “{name}”.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type='button' onClick={() => setConflict(null)}>Choose another number</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
