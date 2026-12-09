import { mutationOptions } from '@tanstack/react-query';
import { createCategory, updateCategory, deleteCategory } from './service';
import { categoryKeys } from './queries';
import { brandKeys } from '@/features/brands/api/queries';
import { productKeys } from '@/features/products/api/queries';
import type { CategoryMutationPayload } from './types';

export const createCategoryMutation = mutationOptions({
  mutationFn: (data: CategoryMutationPayload) => createCategory(data),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void Promise.all([
      client.invalidateQueries({ queryKey: categoryKeys.all }),
      client.invalidateQueries({ queryKey: brandKeys.all }),
      client.invalidateQueries({ queryKey: productKeys.all })
    ]);
  }
});

export const updateCategoryMutation = mutationOptions({
  mutationFn: ({ id, values }: { id: string; values: CategoryMutationPayload }) =>
    updateCategory(id, values),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: categoryKeys.all });
    void client.invalidateQueries({ queryKey: brandKeys.all });
    void client.invalidateQueries({ queryKey: productKeys.all });
  }
});

export const deleteCategoryMutation = mutationOptions({
  mutationFn: ({ id, previewToken }: { id: string; previewToken: string }) =>
    deleteCategory(id, previewToken),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void Promise.all([
      client.invalidateQueries({ queryKey: categoryKeys.all }),
      client.invalidateQueries({ queryKey: brandKeys.all }),
      client.invalidateQueries({ queryKey: productKeys.all })
    ]);
  }
});
