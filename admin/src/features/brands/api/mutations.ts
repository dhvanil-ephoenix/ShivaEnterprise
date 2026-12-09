import { mutationOptions } from '@tanstack/react-query';
import { createBrand, updateBrand, deleteBrand } from './service';
import { brandKeys } from './queries';
import { productKeys } from '@/features/products/api/queries';
import type { BrandMutationPayload } from './types';

export const createBrandMutation = mutationOptions({
  mutationFn: (data: BrandMutationPayload) => createBrand(data),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: brandKeys.all });
  }
});

export const updateBrandMutation = mutationOptions({
  mutationFn: ({ id, values }: { id: string; values: BrandMutationPayload }) =>
    updateBrand(id, values),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: brandKeys.all });
    void client.invalidateQueries({ queryKey: productKeys.all });
  }
});

export const deleteBrandMutation = mutationOptions({
  mutationFn: (id: string) => deleteBrand(id),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: brandKeys.all });
    void client.invalidateQueries({ queryKey: productKeys.all });
  }
});
