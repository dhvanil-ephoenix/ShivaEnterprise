import { mutationOptions } from '@tanstack/react-query';
import { createProduct, updateProduct, deleteProduct } from './service';
import { productKeys } from './queries';
import { categoryKeys } from '@/features/categories/api/queries';
import type { ProductMutationPayload } from './types';

export const createProductMutation = mutationOptions({
  mutationFn: (data: ProductMutationPayload) => createProduct(data),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: productKeys.all });
    void client.invalidateQueries({ queryKey: categoryKeys.all });
  }
});

export const updateProductMutation = mutationOptions({
  mutationFn: ({ id, values }: { id: string; values: ProductMutationPayload }) =>
    updateProduct(id, values),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: productKeys.all });
    void client.invalidateQueries({ queryKey: categoryKeys.all });
  }
});

export const deleteProductMutation = mutationOptions({
  mutationFn: (id: string) => deleteProduct(id),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: productKeys.all });
    void client.invalidateQueries({ queryKey: categoryKeys.all });
  }
});
