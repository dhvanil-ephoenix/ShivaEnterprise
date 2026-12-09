'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { useAppForm } from '@/lib/form';
import { categoryOptionsQueryOptions } from '@/features/categories/api/queries';
import { brandsQueryOptions } from '@/features/brands/api/queries';
import {
  productSchema,
  type ExistingImage,
  type ProductFormValues
} from '@/features/products/schemas/product';
import { uploadFile } from '@/lib/upload';
import { createProductMutation, updateProductMutation } from '../api/mutations';
import type { Product } from '../api/types';

export default function ProductForm({ initialData }: { initialData: Product | null }) {
  const router = useRouter();
  const isEdit = !!initialData;

  const { data: categories = [] } = useQuery(categoryOptionsQueryOptions());
  const { data: brands = [] } = useQuery(brandsQueryOptions());
  const editableBrands = brands.filter(brand => !brand.sharedFromOrganization);
  const [existingImages, setExistingImages] = useState<ExistingImage[]>(
    (initialData?.images ?? []).map((img) => ({
      url: img.url,
      key: img.key,
      externalUrl: img.externalUrl
    }))
  );
  const [uploading, setUploading] = useState(false);

  const createMutation = useMutation({
    ...createProductMutation,
    onSuccess: (...args) => {
      createProductMutation.onSuccess?.(...args);
      toast.success('Product created');
      router.push('/dashboard/product');
    },
    onError: () => toast.error("Couldn't create product. Try again.")
  });

  const updateMutation = useMutation({
    ...updateProductMutation,
    onSuccess: (...args) => {
      updateProductMutation.onSuccess?.(...args);
      toast.success('Product updated');
      router.push('/dashboard/product');
    },
    onError: () => toast.error("Couldn't update product. Try again.")
  });

  const form = useAppForm({
    defaultValues: {
      title: initialData?.title ?? '',
      categoryId: initialData?.categoryId ?? '',
      brandId: initialData?.brandId ?? '',
      variant: initialData?.variant ?? '',
      horsepower: initialData?.horsepower ?? '',
      colours: initialData?.colours ?? [],
      descriptionIntro: initialData?.descriptionIntro ?? '',
      newImages: [] as File[],
      newSpecPdf: [] as File[],
      specSections: initialData?.specSections ?? []
    } as ProductFormValues,
    validators: {
      onSubmit: productSchema
    },
    onSubmit: async ({ value }) => {
      setUploading(true);
      try {
        const [uploadedKeys, specPdfKey] = await Promise.all([
          Promise.all(value.newImages.map(uploadFile)),
          value.newSpecPdf[0] ? uploadFile(value.newSpecPdf[0]) : undefined
        ]);
        const uploadedImages = uploadedKeys.map((key) => ({ key }));

        const keepImages = !!initialData && !uploadedImages.length
          && existingImages.length === initialData.images.length
          && existingImages.every((image, index) => {
            const saved = initialData.images[index];
            return image.key === saved.key && image.externalUrl === saved.externalUrl;
          });
        const keepSpecifications = !!initialData
          && JSON.stringify(value.specSections) === JSON.stringify(initialData.specSections);

        const payload = {
          title: value.title,
          categoryId: value.categoryId,
          brandId: value.brandId,
          variant: value.variant || undefined,
          horsepower: value.horsepower || undefined,
          colours: value.colours,
          descriptionIntro: value.descriptionIntro || undefined,
          specPdfKey,
          images: [
            ...existingImages.map((img) =>
              img.key ? { key: img.key } : { externalUrl: img.externalUrl ?? undefined }
            ),
            ...uploadedImages
          ],
          specSections: value.specSections
        };

        if (isEdit) {
          await updateMutation.mutateAsync({
            id: initialData.id,
            values: {
              ...payload,
              images: keepImages ? undefined : payload.images,
              specSections: keepSpecifications ? undefined : payload.specSections,
              keepImages,
              keepSpecifications
            }
          }).catch(() => {});
        } else {
          await createMutation.mutateAsync(payload).catch(() => {});
        }
      } catch {
        toast.error('Image upload failed. Try again.');
      } finally {
        setUploading(false);
      }
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending || uploading;

  return (
    <form
      className='space-y-8'
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        {/* ─── Images ─── */}
        <div className='space-y-2'>
          <FieldLabel>Images</FieldLabel>
          {existingImages.length > 0 && (
            <div className='flex flex-wrap gap-3'>
              {existingImages.map((img, i) => (
                <div key={img.url} className='bg-muted relative h-48 rounded-md'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt=''
                    className='h-48 w-auto rounded-md object-contain'
                  />
                  <button
                    type='button'
                    onClick={() => setExistingImages((prev) => prev.filter((_, idx) => idx !== i))}
                    aria-label='Remove image'
                    className='bg-destructive text-destructive-foreground absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full'
                  >
                    <Icons.close className='h-3 w-3' />
                  </button>
                </div>
              ))}
            </div>
          )}
          <form.AppField
            name='newImages'
            children={(field) => (
              <field.FileUploadField
                label='Upload new images'
                description='JPG, PNG or WEBP, up to 5MB each'
                maxSize={5 * 1024 * 1024}
                maxFiles={15}
              />
            )}
          />
        </div>

        <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
          <form.AppField
            name='title'
            children={(field) => (
              <field.TextField label='Product Title' required placeholder='e.g. Kubota A211S' />
            )}
          />

          <form.AppField
            name='categoryId'
            listeners={{ onChange: ({ fieldApi, value }) => {
              const selected = editableBrands.find(brand => brand.id === fieldApi.form.getFieldValue('brandId'));
              if (!selected?.categories.some(category => category.id === value)) fieldApi.form.setFieldValue('brandId', '');
            } }}
            children={field => (
              <field.ComboboxField label='Category' required placeholder='Select a category'
                options={categories.map(category => ({ value: category.id, label: category.name }))} />
            )}
          />
          <form.Subscribe selector={state => state.values.categoryId}>
            {categoryId => {
              const options = editableBrands.filter(brand => brand.categories.some(category => category.id === categoryId))
                .map(brand => ({ value: brand.id, label: brand.name }));
              return (
                <form.AppField name='brandId' children={field => (
                  <field.ComboboxField label='Brand' required disabled={!categoryId}
                    options={options} placeholder={categoryId ? 'Select a brand' : 'Select a category first'}
                    emptyMessage='No matching brands.'
                    description={categoryId && !options.length ? 'Assign a brand to this category in Brands.' : undefined} />
                )} />
              );
            }}
          </form.Subscribe>

          <form.AppField
            name='variant'
            children={(field) => (
              <field.TextField label='Variant' placeholder='e.g. Standard / Deluxe' />
            )}
          />

          <form.AppField
            name='horsepower'
            children={(field) => <field.TextField label='Horsepower' placeholder='e.g. 21 HP' />}
          />
        </div>

        <form.AppField
          name='colours'
          mode='array'
          children={(field) => (
            <field.TagsField label='Colours' placeholder='Type a colour and press Enter...' />
          )}
        />

        <form.AppField
          name='descriptionIntro'
          children={(field) => (
            <field.TextareaField label='Description' placeholder='Product description' rows={4} />
          )}
        />

        <div className='space-y-2'>
          <FieldLabel>Spec Sheet PDF</FieldLabel>
          {initialData?.specPdfUrl && (
            <a
              href={initialData.specPdfUrl}
              target='_blank'
              rel='noreferrer'
              className='text-primary flex w-fit items-center gap-1.5 text-sm hover:underline'
            >
              <Icons.fileTypePdf className='h-4 w-4' /> View current PDF
            </a>
          )}
          <form.AppField
            name='newSpecPdf'
            children={(field) => (
              <field.FileUploadField
                label='Upload new spec sheet'
                description='PDF, up to 10MB'
                maxSize={10 * 1024 * 1024}
                maxFiles={1}
                accept={{ 'application/pdf': [] }}
              />
            )}
          />
        </div>

        {/* ─── Spec sections (dynamic array of {name, fields[]}) ─── */}
        <div className='space-y-3'>
          <FieldLabel>Specifications</FieldLabel>
          <form.Field
            name='specSections'
            mode='array'
            children={(sectionsField) => (
              <div className='space-y-4'>
                {sectionsField.state.value.map((_, sectionIndex) => (
                  <div key={sectionIndex} className='space-y-2 rounded-md border p-3'>
                    <div className='flex items-center gap-2'>
                      <form.Field
                        name={`specSections[${sectionIndex}].name`}
                        children={(nameField) => {
                          const invalid =
                            nameField.state.meta.isTouched && !nameField.state.meta.isValid;
                          return (
                            <Field className='flex-1' data-invalid={invalid}>
                              <Input
                                placeholder='Section name (e.g. Engine)'
                                value={nameField.state.value}
                                onChange={(e) => nameField.handleChange(e.target.value)}
                                onBlur={nameField.handleBlur}
                                aria-invalid={invalid}
                              />
                              {invalid && <FieldError errors={nameField.state.meta.errors} />}
                            </Field>
                          );
                        }}
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        onClick={() => sectionsField.removeValue(sectionIndex)}
                        aria-label='Remove section'
                      >
                        <Icons.trash className='h-4 w-4' />
                      </Button>
                    </div>

                    <form.Field
                      name={`specSections[${sectionIndex}].fields`}
                      mode='array'
                      children={(fieldsField) => (
                        <div className='space-y-2 pl-2'>
                          {fieldsField.state.value.map((_, fieldIndex) => (
                            <div key={fieldIndex} className='flex items-center gap-2'>
                              <form.Field
                                name={`specSections[${sectionIndex}].fields[${fieldIndex}].key`}
                                children={(keyField) => (
                                  <Input
                                    className='flex-1'
                                    placeholder='Key (e.g. HP Category)'
                                    value={keyField.state.value}
                                    onChange={(e) => keyField.handleChange(e.target.value)}
                                    onBlur={keyField.handleBlur}
                                  />
                                )}
                              />
                              <form.Field
                                name={`specSections[${sectionIndex}].fields[${fieldIndex}].value`}
                                children={(valueField) => (
                                  <Input
                                    className='flex-1'
                                    placeholder='Value (e.g. 21 HP)'
                                    value={valueField.state.value}
                                    onChange={(e) => valueField.handleChange(e.target.value)}
                                    onBlur={valueField.handleBlur}
                                  />
                                )}
                              />
                              <Button
                                type='button'
                                variant='ghost'
                                size='icon'
                                onClick={() => fieldsField.removeValue(fieldIndex)}
                                aria-label='Remove field'
                              >
                                <Icons.close className='h-4 w-4' />
                              </Button>
                            </div>
                          ))}
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={() => fieldsField.pushValue({ key: '', value: '' })}
                          >
                            <Icons.add className='mr-2 h-4 w-4' /> Add Field
                          </Button>
                        </div>
                      )}
                    />
                  </div>
                ))}
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => sectionsField.pushValue({ name: '', fields: [] })}
                >
                  <Icons.add className='mr-2 h-4 w-4' /> Add Spec Section
                </Button>
              </div>
            )}
          />
        </div>
      </FieldGroup>

      <div className='flex justify-end gap-2'>
        <Button type='button' variant='outline' onClick={() => router.back()}>
          Cancel
        </Button>
        <LoadingButton loading={isPending} type='submit'>
          {isEdit ? 'Update Product' : 'Add Product'}
        </LoadingButton>
      </div>
    </form>
  );
}
