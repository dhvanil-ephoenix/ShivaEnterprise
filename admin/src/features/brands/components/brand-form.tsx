'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { categoryOptionsQueryOptions } from '@/features/categories/api/queries';
import { ClientError } from 'graphql-request';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { FieldGroup, FieldLabel } from '@/components/ui/field';
import { Icons } from '@/components/icons';
import { useAppForm } from '@/lib/form';
import { uploadFile } from '@/lib/upload';
import { createBrandMutation, updateBrandMutation } from '../api/mutations';
import type { Brand } from '../api/types';
import { brandSchema, type BrandFormValues } from '../schemas/brand';

export default function BrandForm({ initialData }: { initialData: Brand | null }) {
  const router = useRouter();
  const isEdit = !!initialData;
  const categories = useQuery(categoryOptionsQueryOptions());

  const [existingLogo, setExistingLogo] = useState(
    initialData?.logoUrl ? { url: initialData.logoUrl } : null
  );
  const [uploading, setUploading] = useState(false);

  const createMutation = useMutation({
    ...createBrandMutation,
    onSuccess: (...args) => {
      createBrandMutation.onSuccess?.(...args);
      toast.success('Brand created');
      router.push('/dashboard/brands');
    },
    onError: () => toast.error("Couldn't create brand. Try again.")
  });

  const updateMutation = useMutation({
    ...updateBrandMutation,
    onSuccess: (...args) => {
      updateBrandMutation.onSuccess?.(...args);
      toast.success('Brand updated');
      router.push('/dashboard/brands');
    },
    onError: error => toast.error(error instanceof ClientError
      ? error.response.errors?.[0]?.message || "Couldn't update brand."
      : "Couldn't update brand. Try again.")
  });

  const form = useAppForm({
    defaultValues: {
      name: initialData?.name ?? '',
      categoryIds: initialData?.categories.map(category => category.id) ?? [],
      newLogo: [] as File[]
    } as BrandFormValues,
    validators: {
      onSubmit: brandSchema
    },
    onSubmit: async ({ value }) => {
      setUploading(true);
      try {
        const logoKey = value.newLogo[0]
          ? await uploadFile(value.newLogo[0])
          : existingLogo
            ? undefined
            : null;
        const payload = { name: value.name, categoryIds: value.categoryIds, logoKey };
        if (isEdit) {
          await updateMutation.mutateAsync({ id: initialData.id, values: payload }).catch(() => {});
        } else {
          await createMutation.mutateAsync(payload).catch(() => {});
        }
      } catch {
        toast.error('Logo upload failed. Try again.');
      } finally {
        setUploading(false);
      }
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending || uploading;

  return (
    <div className='space-y-8'>
      <form
        className='space-y-8'
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        <FieldGroup>
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField label='Brand Name' required placeholder='e.g. Kubota' />
            )}
          />
          <form.AppField
            name='categoryIds'
            mode='array'
            children={field => (
              <field.CheckboxGroupField
                label='Categories'
                required
                description={categories.isPending ? 'Loading categories…' : categories.isError ? 'Could not load categories.' :
                  categories.data?.length ? 'Select every category this brand supplies.' : 'Create a category first.'}
                options={(categories.data ?? []).map(category => ({ value: category.id, label: category.name }))}
                className='grid grid-cols-1 sm:grid-cols-2'
              />
            )}
          />
          <div className='space-y-2'>
            <FieldLabel>Logo</FieldLabel>
            {existingLogo && (
              <div className='relative h-48 rounded-md'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={existingLogo.url}
                  alt=''
                  className='h-48 w-auto rounded-md object-contain'
                />
                <button
                  type='button'
                  onClick={() => setExistingLogo(null)}
                  aria-label='Remove logo'
                  className='bg-destructive text-destructive-foreground absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full'
                >
                  <Icons.close className='h-3 w-3' />
                </button>
              </div>
            )}
            <form.AppField
              name='newLogo'
              children={(field) => (
                <field.FileUploadField
                  label='Upload logo'
                  description='JPG, PNG or WEBP, up to 5MB'
                  maxSize={5 * 1024 * 1024}
                  maxFiles={1}
                />
              )}
            />
          </div>
        </FieldGroup>

        <div className='flex justify-end gap-2'>
          <Button type='button' variant='outline' onClick={() => router.back()}>
            Cancel
          </Button>
          <LoadingButton loading={isPending} type='submit'>
            {isEdit ? 'Update Brand' : 'Create Brand'}
          </LoadingButton>
        </div>
      </form>

    </div>
  );
}
