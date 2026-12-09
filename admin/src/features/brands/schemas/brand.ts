import * as z from 'zod';

const MAX_FILE_SIZE = 5_000_000;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const newLogoFileSchema = z
  .instanceof(File)
  .refine((file) => file.size <= MAX_FILE_SIZE, 'Max file size is 5MB.')
  .refine((file) => ACCEPTED_IMAGE_TYPES.includes(file.type), '.jpg, .jpeg, .png and .webp only.');

export const brandSchema = z.object({
  name: z.string().min(1, 'Brand name is required'),
  categoryIds: z.array(z.string()).min(1, 'Select at least one category'),
  newLogo: z.array(newLogoFileSchema).max(1)
});

export type BrandFormValues = {
  name: string;
  categoryIds: string[];
  newLogo: File[];
};
