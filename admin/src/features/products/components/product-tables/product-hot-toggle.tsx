'use client';

import { createContext, useContext, useId, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClientError } from 'graphql-request';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { hotProductsQueryOptions, productKeys } from '../../api/queries';
import { setProductHot } from '../../api/service';
import type { Product, ProductsResponse } from '../../api/types';

const MAX_HOT_PRODUCTS = 4;

type HotToggleContextValue = {
  pending: boolean;
  pendingChange?: HotMutationVariables;
  toggle: (product: Product, trigger: HTMLButtonElement) => void;
};

type HotMutationVariables = { id: string; hot: boolean; replaceId?: string; product?: Product };

const HotToggleContext = createContext<HotToggleContextValue | null>(null);

export function ProductHotToggleProvider({ children }: { children: ReactNode }) {
  const groupName = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [replacementId, setReplacementId] = useState('');
  const client = useQueryClient();
  const selection = useQuery(hotProductsQueryOptions);
  const selected = selection.data?.items ?? [];
  const selectedCount = selection.data?.totalCount ?? selected.length;
  const overLimit = selectedCount > MAX_HOT_PRODUCTS;
  const atLimit = selectedCount >= MAX_HOT_PRODUCTS;
  const replacement = selected.find(item => item.id === replacementId);

  const mutation = useMutation({
    mutationFn: ({ id, hot, replaceId }: HotMutationVariables) =>
      setProductHot(id, hot, replaceId),
    onSuccess: (_, { id, hot, replaceId, product: changedProduct }) => {
      client.setQueriesData<ProductsResponse>({ queryKey: [...productKeys.all, 'list'] }, previous => previous && ({
        ...previous,
        items: previous.items.map(item => item.id === id ? { ...item, isHot: hot }
          : item.id === replaceId ? { ...item, isHot: false } : item)
      }));
      client.setQueryData(hotProductsQueryOptions.queryKey, previous => {
        if (!previous) return previous;
        const items = previous.items.filter(item => item.id !== id && item.id !== replaceId);
        if (hot && changedProduct) items.push({ id, title: changedProduct.title });
        return { items, totalCount: items.length };
      });
      void client.invalidateQueries({ queryKey: productKeys.all });
      setReplacementId('');
      if (id === product?.id || replaceId) {
        setOpen(false);
        setProduct(null);
      }
      toast.success(replaceId ? 'Hot Product replaced' : hot ? 'Marked as a Hot Product' : 'Removed from Hot Products');
    },
    onError: async (error, variables) => {
      const messages = error instanceof ClientError ? error.response.errors?.map(item => item.message) : [];
      if (variables.hot && messages?.some(message => message === 'HOT_PRODUCT_LIMIT' || message === 'HOT_PRODUCT_SELECTION_CHANGED')) {
        setProduct(variables.product ?? product);
        setReplacementId('');
        setOpen(true);
        if (variables.replaceId) toast.info('The starred products changed. Review the current selection.');
        await client.invalidateQueries({ queryKey: hotProductsQueryOptions.queryKey });
        return;
      }
      if (variables.hot && messages?.includes('HOT_PRODUCT_NEEDS_LIVE_IMAGE')) {
        toast.error('Hot Products need to be live and have a photo.');
        return;
      }
      toast.error('Could not update Hot Products. Try again.');
    }
  });

  function toggle(item: Product, button: HTMLButtonElement) {
    if (mutation.isPending) return;
    trigger.current = button;
    if (item.isHot) {
      mutation.mutate({ id: item.id, hot: false });
      return;
    }
    if (!item.isPublished || !item.images.some(image => image.url?.trim())) return;
    if (selectedCount >= MAX_HOT_PRODUCTS) {
      setProduct(item);
      setReplacementId('');
      setOpen(true);
      return;
    }
    mutation.mutate({ id: item.id, hot: true, product: item });
  }

  function confirmSelection() {
    if (!product || (atLimit && !replacement)) return;
    if (overLimit && replacement) {
      mutation.mutate({ id: replacement.id, hot: false });
      return;
    }
    mutation.mutate({
      id: product.id,
      hot: true,
      replaceId: atLimit ? replacement?.id : undefined,
      product
    });
  }

  const contextValue = { pending: mutation.isPending, pendingChange: mutation.isPending ? mutation.variables : undefined, toggle };
  const label = product ? `Choose a product to ${overLimit ? 'unstar and make room for' : 'replace with'} ${product.title}.` : '';

  return (
    <HotToggleContext.Provider value={contextValue}>
      {children}
      <Dialog open={open} onOpenChange={next => {
        if (mutation.isPending) return;
        setOpen(next);
        if (!next) {
          setReplacementId('');
          setProduct(null);
        }
      }}>
        <DialogContent className='sm:max-w-md' finalFocus={trigger} showCloseButton={!mutation.isPending}>
          <DialogHeader className='pr-7'>
            <DialogTitle>Manage Hot Products</DialogTitle>
            <DialogDescription>Each organization can star up to four products.</DialogDescription>
          </DialogHeader>

          {selection.isPending ? (
            <p role='status' className='text-muted-foreground'>Loading starred products…</p>
          ) : selection.isError ? (
            <div className='flex flex-wrap items-center gap-2'>
              <p role='alert'>Could not load starred products.</p>
              <Button type='button' variant='outline' size='sm' onClick={() => void selection.refetch()}>Try again</Button>
            </div>
          ) : atLimit ? (
            <fieldset className='grid min-w-0 gap-2' disabled={mutation.isPending || selection.isFetching}>
              <legend className='mb-3 text-sm'>{label}</legend>
              <div className='grid max-h-[40svh] gap-2 overflow-y-auto p-0.5'>
                {selected.filter(item => item.id !== product?.id).map(item => (
                  <label key={item.id} className='flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-checked:border-amber-600 has-checked:bg-amber-500/10'>
                    <input
                      type='radio'
                      name={groupName}
                      checked={replacementId === item.id}
                      onChange={() => setReplacementId(item.id)}
                      className='size-4 shrink-0 accent-amber-600'
                    />
                    <span className='min-w-0 break-words font-medium'>{item.title}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p>There is room to add <strong>{product?.title}</strong>.</p>
          )}

          <DialogFooter>
            <Button type='button' variant='outline' disabled={mutation.isPending} onClick={() => {
              setReplacementId('');
              setOpen(false);
              setProduct(null);
            }}>Cancel</Button>
            <Button
              type='button'
              disabled={!selection.data || selection.isError || selection.isFetching || mutation.isPending || (atLimit && !replacement)}
              onClick={confirmSelection}
            >
              {overLimit ? 'Remove star' : atLimit ? 'Replace Hot Product' : 'Add to Hot Products'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </HotToggleContext.Provider>
  );
}

export function ProductHotToggle({ product }: { product: Product }) {
  const context = useContext(HotToggleContext);
  const buttonRef = useRef<HTMLButtonElement>(null);
  if (!context) throw new Error('ProductHotToggle requires ProductHotToggleProvider');

  const label = `Hot Product: ${product.title}`;
  const change = context.pendingChange;
  const starred = change?.id === product.id ? change.hot : change?.replaceId === product.id ? false : product.isHot;
  const missingRequirements = !product.isPublished || !product.images.some(image => image.url?.trim());
  const hint = starred ? 'Remove from Hot Products'
    : missingRequirements
      ? 'Mark as Hot Product. A live product with a photo appears on the website.'
      : 'Add to Hot Products';

  return (
    <Button
      ref={buttonRef}
      type='button'
      variant='ghost'
      size='icon'
      aria-label={label}
      aria-pressed={starred}
      title={hint}
      disabled={context.pending || (missingRequirements && !starred)}
      onClick={() => buttonRef.current && context.toggle(product, buttonRef.current)}
      className='size-9 text-muted-foreground aria-pressed:text-amber-700 dark:aria-pressed:text-amber-400'
    >
      <Icons.exclusive size={19} aria-hidden fill={starred ? 'currentColor' : 'none'} />
    </Button>
  );
}
