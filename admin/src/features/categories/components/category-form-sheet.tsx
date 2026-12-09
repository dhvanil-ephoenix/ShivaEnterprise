'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ClientError } from 'graphql-request';
import { toast } from 'sonner';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { useAppForm } from '@/lib/form';
import { uploadCategoryImage } from '@/lib/upload';
import { createCategoryMutation, updateCategoryMutation } from '../api/mutations';
import { categoryOptionsQueryOptions, categorySharingOptionsQueryOptions } from '../api/queries';
import type { Category } from '../api/types';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required'),
  description: z.string().max(400, 'Description must be 400 characters or fewer'),
  newImage: z.array(z.custom<File>()).max(1)
});

function showSaveError(error: Error) {
  const message = error instanceof ClientError ? error.response.errors?.[0]?.message : undefined;
  toast.error(
    message && message !== 'Internal server error'
      ? message
      : "Couldn't save the category. Try again."
  );
}

interface CategoryFormSheetProps {
  category?: Category;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CategoryFormSheet({ category, open, onOpenChange }: CategoryFormSheetProps) {
  const { data: categories = [] } = useQuery({ ...categoryOptionsQueryOptions(), enabled: open });
  const sharingQuery = useQuery({
    ...categorySharingOptionsQueryOptions(category?.id),
    enabled: open
  });
  const sharingOptions = sharingQuery.data;
  const [removeImage, setRemoveImage] = useState(false);
  const [sharingDraft, setSharingDraft] = useState<string[] | null>(null);
  const selectedOrganizationIds = sharingDraft ?? sharingOptions?.selectedOrganizationIds ?? [];
  const [uploading, setUploading] = useState(false);
  const lastUpload = useRef<{ file: File; key: string } | null>(null);

  function duplicateMessage(name: string) {
    const normalized = name.trim().toLowerCase();
    if (normalized === category?.name.trim().toLowerCase()) return;
    const match = categories.find((item) => item.name.trim().toLowerCase() === normalized);
    if (match) return `"${match.name}" already exists.`;
  }

  const createMutation = useMutation({
    ...createCategoryMutation,
    onSuccess: (...args) => {
      createCategoryMutation.onSuccess?.(...args);
      toast.success('Category created');
      closeForm();
    },
    onError: showSaveError
  });

  const updateMutation = useMutation({
    ...updateCategoryMutation,
    onSuccess: (...args) => {
      updateCategoryMutation.onSuccess?.(...args);
      toast.success('Category updated');
      closeForm();
    },
    onError: showSaveError
  });

  const form = useAppForm({
    defaultValues: {
      name: category?.name ?? '',
      description: category?.description ?? '',
      newImage: [] as File[]
    },
    validators: { onSubmit: categorySchema },
    onSubmit: async ({ value }) => {
      const duplicate = duplicateMessage(value.name);
      if (duplicate) {
        toast.error(duplicate);
        return;
      }

      let imageKey: string | null | undefined = removeImage ? null : undefined;
      const file = value.newImage[0];
      if (file) {
        setUploading(true);
        try {
          if (lastUpload.current?.file !== file) {
            lastUpload.current = { file, key: await uploadCategoryImage(file) };
          }
          imageKey = lastUpload.current.key;
        } catch {
          toast.error("Couldn't upload the category image. Try again.");
          return;
        } finally {
          setUploading(false);
        }
      }

      const payload: {
        name: string;
        description: string | null;
        imageKey: string | null | undefined;
        shareToOrganizationIds?: string[];
      } = {
        name: value.name.trim(),
        description: value.description.trim() || null,
        imageKey
      };
      if (sharingOptions?.canManageSharing && sharingDraft !== null) {
        payload.shareToOrganizationIds = sharingDraft;
      }
      if (category) {
        await updateMutation.mutateAsync({ id: category.id, values: payload }).catch(() => {});
      } else {
        await createMutation.mutateAsync(payload).catch(() => {});
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: category?.name ?? '',
      description: category?.description ?? '',
      newImage: []
    });
  }, [open, category?.name, category?.description, form]);

  const isPending = uploading || createMutation.isPending || updateMutation.isPending;
  const sharingReady = Boolean(sharingOptions) && !sharingQuery.isError;
  const canEditSharedDetails =
    !category || sharingOptions?.available === false || sharingOptions?.canManageSharing === true;
  const organizations = sharingOptions?.organizations ?? [];

  function toggleOrganization(organizationId: string) {
    setSharingDraft((draft) => {
      const current = draft ?? sharingOptions?.selectedOrganizationIds ?? [];
      return current.includes(organizationId)
        ? current.filter((id) => id !== organizationId)
        : [...current, organizationId];
    });
  }

  function closeForm() {
    onOpenChange(false);
    form.reset();
    setRemoveImage(false);
    setSharingDraft(null);
    lastUpload.current = null;
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true);
        else if (!isPending) closeForm();
      }}
    >
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{category ? 'Edit Category' : 'New Category'}</SheetTitle>
          <SheetDescription>Set the category name, description and catalog image.</SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id='category-form-sheet'
            className='space-y-4 p-4'
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label='Category Name'
                    required
                    placeholder='e.g. Tractor'
                    disabled={!canEditSharedDetails}
                  />
                )}
              />
              <form.Subscribe selector={(state) => state.values.name}>
                {(name) => {
                  const message = duplicateMessage(name);
                  return message ? (
                    <p role='status' className='text-destructive text-sm'>
                      {message}
                    </p>
                  ) : null;
                }}
              </form.Subscribe>
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField
                    label='Description'
                    placeholder='Short description shown on homepage category cards...'
                    rows={3}
                    maxLength={400}
                    showCount
                    disabled={!canEditSharedDetails}
                  />
                )}
              />
              <fieldset className='min-w-0 space-y-3 rounded-lg border p-3'>
                <legend className='px-1 text-sm font-medium'>Share with organizations</legend>
                <p className='text-muted-foreground text-xs'>
                  Select which organizations share this category. Each shared product and brand has
                  the same Live or Draft status in both catalogs.
                </p>
                {organizations.length > 0 && !sharingOptions?.sharedFromOrganization && (
                  <>
                    <p role='status' className='text-muted-foreground text-xs'>
                      {selectedOrganizationIds.length} of {organizations.length} selected
                    </p>
                    <div className='grid max-h-64 gap-2 overflow-y-auto p-0.5'>
                      {organizations.map((organization) => {
                        const selected = selectedOrganizationIds.includes(organization.id);
                        return (
                          <Button
                            key={organization.id}
                            type='button'
                            variant={selected ? 'secondary' : 'outline'}
                            className='h-auto min-h-10 w-full justify-between gap-2 px-3 py-2 text-start whitespace-normal'
                            aria-pressed={selected}
                            disabled={!sharingOptions?.available || !sharingOptions.canManageSharing || isPending}
                            onClick={() => toggleOrganization(organization.id)}
                          >
                            <span className='min-w-0 break-words'>{organization.name}</span>
                            <span aria-hidden='true' className='flex shrink-0 items-center gap-1 text-xs'>
                              {selected && <Icons.check className='size-4' />}
                              {selected ? 'Selected' : 'Select'}
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  </>
                )}
                {sharingOptions &&
                  !sharingOptions.canManageSharing &&
                  sharingOptions.sharedFromOrganization && (
                    <p className='text-muted-foreground text-sm'>
                      Shared from {sharingOptions.sharedFromOrganization.name}. The source
                      organization manages sharing.
                    </p>
                  )}
                {sharingOptions && !sharingOptions.available && (
                  <p role='status' className='text-muted-foreground text-sm'>
                    Category sharing is unavailable until its database migration is applied. You can
                    still save this category normally.
                  </p>
                )}
                {sharingOptions?.canManageSharing && sharingOptions.organizations.length === 0 && (
                  <p className='text-muted-foreground text-sm'>
                    No other organizations are available for your account.
                  </p>
                )}
                {sharingQuery.isError && (
                  <div className='flex flex-wrap items-center gap-2'>
                    <p role='alert' className='text-destructive text-sm'>
                      Could not load organization sharing settings.
                    </p>
                    <Button type='button' variant='outline' size='sm' onClick={() => void sharingQuery.refetch()}>
                      Retry
                    </Button>
                  </div>
                )}
              </fieldset>
              {category?.imageUrl && (
                <Field>
                  <FieldLabel>Current category image</FieldLabel>
                  {!removeImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.imageUrl}
                      alt={category.name}
                      className='bg-muted h-32 w-full rounded-md object-contain'
                    />
                  )}
                  {canEditSharedDetails && (
                    <Button
                      type='button'
                      variant='outline'
                      className='self-start'
                      onClick={() => setRemoveImage(!removeImage)}
                    >
                      {removeImage ? 'Keep current image' : 'Remove current image'}
                    </Button>
                  )}
                </Field>
              )}
              {canEditSharedDetails && (
                <form.AppField
                  name='newImage'
                  children={(field) => (
                    <field.FileUploadField
                      label='Category image'
                      description='JPEG, PNG, WebP, AVIF or GIF, up to 5 MB.'
                      accept={{
                        'image/jpeg': [],
                        'image/png': [],
                        'image/webp': [],
                        'image/avif': [],
                        'image/gif': []
                      }}
                    />
                  )}
                />
              )}
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <Button type='button' variant='outline' disabled={isPending} onClick={closeForm}>
            Cancel
          </Button>
          <LoadingButton
            loading={isPending}
            disabled={!sharingReady}
            type='submit'
            form='category-form-sheet'
          >
            {category ? 'Update Category' : 'Create Category'}
          </LoadingButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function CategoryFormSheetTrigger() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> Add Category
      </Button>
      <CategoryFormSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
