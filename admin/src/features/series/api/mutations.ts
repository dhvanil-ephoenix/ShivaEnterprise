import { mutationOptions } from '@tanstack/react-query';
import { createSeries, deleteSeries } from './service';
import { brandKeys } from '@/features/brands/api/queries';

export const createSeriesMutation = mutationOptions({
  mutationFn: ({ brandId, name }: { brandId: string; name: string }) => createSeries(brandId, name),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: brandKeys.all });
  }
});

export const deleteSeriesMutation = mutationOptions({
  mutationFn: (id: string) => deleteSeries(id),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: brandKeys.all });
  }
});
