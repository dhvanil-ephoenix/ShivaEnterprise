'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { graphqlClient } from '@/lib/graphql-client';

const publicationFields = {
  category: 'setCategoryPublication',
  product: 'setProductPublication',
  brand: 'setBrandPublication'
};

export function CatalogPublication({ id, name, live, entity, disabled = false }: {
  id: string; name: string; live: boolean; entity: keyof typeof publicationFields; disabled?: boolean;
}) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (next: boolean) => {
      const field = publicationFields[entity];
      await graphqlClient.request(`mutation SetVisibility($id: String!, $live: Boolean!) { ${field}(id: $id, live: $live) }`, { id, live: next });
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['categories'] }),
        client.invalidateQueries({ queryKey: ['products'] }),
        client.invalidateQueries({ queryKey: ['brands'] })
      ]);
      toast.success('Visibility updated');
    },
    onError: () => toast.error('Could not update visibility. Try again.')
  });
  return <div className='flex items-center gap-2'>
    <Switch checked={live} disabled={disabled || mutation.isPending} aria-label={`Set visibility for ${name}`}
      onCheckedChange={next => mutation.mutate(next)} />
    <span className='text-sm'>{live ? 'Live' : 'Draft'}</span>
  </div>;
}
