import { mutationOptions } from '@tanstack/react-query';
import { createOrganization, switchOrganization, renameOrganization } from './actions';
import { organizationKeys } from './queries';

export const createOrganizationMutation = mutationOptions({
  mutationFn: ({ name, route }: { name: string; route: string }) => createOrganization(name, route)
});

export const switchOrganizationMutation = mutationOptions({
  mutationFn: ({ organizationId, route }: { organizationId: string; route: string }) => switchOrganization(organizationId, route)
});

export const renameOrganizationMutation = mutationOptions({
  mutationFn: (name: string) => renameOrganization(name),
  onSuccess: (_data, _variables, _onMutateResult, { client }) => {
    void client.invalidateQueries({ queryKey: organizationKeys.all });
  }
});
