import * as z from 'zod';

const MAX_FILE_SIZE = 5_000_000;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_PDF_SIZE = 10_000_000;

const newImageFileSchema = z
  .instanceof(File)
  .refine((file) => file.size <= MAX_FILE_SIZE, 'Max file size is 5MB.')
  .refine((file) => ACCEPTED_IMAGE_TYPES.includes(file.type), '.jpg, .jpeg, .png and .webp only.');

const newPdfFileSchema = z
  .instanceof(File)
  .refine((file) => file.size <= MAX_PDF_SIZE, 'Max file size is 10MB.')
  .refine((file) => file.type === 'application/pdf', 'PDF only.');

export const productSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters.'),
  categoryId: z.string().min(1, 'Please select a category'),
  brandId: z.string().min(1, 'Please select a brand'),
  variant: z.string(),
  horsepower: z.string(),
  colours: z.array(z.string()),
  descriptionIntro: z.string(),
  newImages: z.array(newImageFileSchema),
  newSpecPdf: z.array(newPdfFileSchema).max(1),
  specSections: z.array(
    z.object({
      name: z.string().min(1, 'Section name is required'),
      fields: z.array(
        z.object({
          key: z.string().min(1, 'Key is required'),
          value: z.string()
        })
      )
    })
  )
});

/** Already-uploaded images kept from the existing product (edit mode). Managed as
 * separate React state in ProductForm, not part of the TanStack Form values. */
export type ExistingImage = { url: string; key: string | null; externalUrl: string | null };

export type ProductFormValues = {
  title: string;
  categoryId: string;
  brandId: string;
  variant: string;
  horsepower: string;
  colours: string[];
  descriptionIntro: string;
  newImages: File[];
  newSpecPdf: File[];
  specSections: { name: string; fields: { key: string; value: string }[] }[];
};
