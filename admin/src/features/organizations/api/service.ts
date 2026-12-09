// ============================================================
// Organization Service — Data Access Layer
// ============================================================
// This is the ONLY file you modify when connecting to your backend.
// Queries (queries.ts) and components import from here — they never change.
// Real NestJS GraphQL backend via graphql-request.
// ============================================================

import { gql } from 'graphql-request';
import { graphqlClient } from '@/lib/graphql-client';
import type { Organization } from './types';

const ORGANIZATION_FIELDS = `
  id
  name
  slug
`;

const MY_ORGANIZATIONS_QUERY = gql`
  query MyOrganizations {
    myOrganizations {
      ${ORGANIZATION_FIELDS}
    }
  }
`;

export const CREATE_ORGANIZATION_MUTATION = gql`
  mutation CreateOrganization($input: CreateOrganizationInput!) {
    createOrganization(input: $input) {
      ${ORGANIZATION_FIELDS}
    }
  }
`;

export const SWITCH_ORGANIZATION_MUTATION = gql`
  mutation SwitchOrganization($input: SwitchOrganizationInput!) {
    switchOrganization(input: $input) {
      ${ORGANIZATION_FIELDS}
    }
  }
`;

export const RENAME_ORGANIZATION_MUTATION = gql`
  mutation RenameOrganization($input: RenameOrganizationInput!) {
    renameOrganization(input: $input) {
      ${ORGANIZATION_FIELDS}
    }
  }
`;

export async function getMyOrganizations(): Promise<Organization[]> {
  const data = await graphqlClient.request<{ myOrganizations: Organization[] }>(
    MY_ORGANIZATIONS_QUERY
  );
  return data.myOrganizations;
}
