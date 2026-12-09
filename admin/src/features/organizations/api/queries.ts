import { queryOptions } from '@tanstack/react-query';
import { getMyOrganizations } from './service';
import type { Organization } from './types';

export type { Organization };

export const organizationKeys = {
  all: ['organizations'] as const,
  mine: () => [...organizationKeys.all, 'mine'] as const
};

export const myOrganizationsQueryOptions = () =>
  queryOptions({
    queryKey: organizationKeys.mine(),
    queryFn: () => getMyOrganizations()
  });
