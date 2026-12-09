'use client';

import { useId, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ClientError } from 'graphql-request';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { LoadingButton } from '@/components/ui/loading-button';
import { Modal } from '@/components/ui/modal';
import { deleteCategoryMutation } from '../api/mutations';
import { getCategoryDeletionPreview } from '../api/service';
import type { Category } from '../api/types';

export function DeleteCategoryDialog({
  category,
  onClose
}: {
  category: Category;
  onClose: () => void;
}) {
  const checkboxId = useId();
  const [confirmedToken, setConfirmedToken] = useState<string>();
  const preview = useQuery({
    queryKey: ['category-deletion-preview', category.id],
    queryFn: () => getCategoryDeletionPreview(category.id),
    refetchOnMount: 'always'
  });
  const mutation = useMutation({
    ...deleteCategoryMutation,
    onSuccess: async (...args) => {
      await deleteCategoryMutation.onSuccess?.(...args);
      toast.success('Category and its contents deleted');
      onClose();
    },
    onError: error => {
      setConfirmedToken(undefined);
      const message = error instanceof ClientError ? error.response.errors?.[0]?.message : undefined;
      toast.error(message?.startsWith('Category contents changed.')
        ? message
        : "Couldn't delete the category. Please try again.");
      void preview.refetch();
    }
  });

  const details = preview.data;
  const ready = !!details && !preview.isFetching && !preview.isError;
  const confirmed = ready && confirmedToken === details.token;
  return (
    <Modal
      title={`Delete ${details?.category.name ?? category.name}?`}
      description='The category and its listed products will be permanently deleted.'
      isOpen
      onClose={() => { if (!mutation.isPending) onClose(); }}
    >
      {preview.isFetching && <p role='status' className='text-sm'>Checking category contents…</p>}
      {preview.isError && !preview.isFetching && (
        <div className='space-y-2 text-sm'>
          <p role='alert'>Could not load the category contents.</p>
          <Button variant='outline' onClick={() => void preview.refetch()}>Retry</Button>
        </div>
      )}
      {ready && (
        <>
          <p className='mb-2 text-sm font-medium'>
            {details.products.length} products
          </p>
          <ul className='max-h-56 space-y-2 overflow-y-auto rounded-md border p-3 text-sm' aria-label='Items to delete'>
            <li className='font-medium'>{details.category.name}</li>
            {details.products.map(product => <li key={product.id}>{product.title}</li>)}
          </ul>
          <div className='mt-4 flex items-start gap-3 text-sm'>
            <Checkbox
              id={checkboxId}
              checked={confirmed}
              disabled={mutation.isPending}
              onCheckedChange={checked => setConfirmedToken(checked ? details.token : undefined)}
            />
            <label htmlFor={checkboxId}>I understand that all listed items will be permanently deleted.</label>
          </div>
        </>
      )}
      <div className='flex justify-end gap-2 pt-5'>
        <Button variant='outline' disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
        <LoadingButton
          variant='destructive'
          loading={mutation.isPending}
          disabled={!confirmed}
          onClick={() => {
            if (confirmed) mutation.mutate({ id: category.id, previewToken: details.token });
          }}
        >
          Delete category and contents
        </LoadingButton>
      </div>
    </Modal>
  );
}
