// ============================================================
// Series Service — Data Access Layer
// ============================================================
// Real NestJS GraphQL backend via graphql-request.
// ============================================================

import { gql } from 'graphql-request';
import { graphqlClient } from '@/lib/graphql-client';
import type { Series } from '@/features/brands/api/types';

const SERIES_QUERY = gql`
  query Series($brandId: String!) {
    series(brandId: $brandId) {
      id
      name
      brandId
    }
  }
`;

const CREATE_SERIES_MUTATION = gql`
  mutation CreateSeries($input: CreateSeriesInput!) {
    createSeries(input: $input) {
      id
    }
  }
`;

const DELETE_SERIES_MUTATION = gql`
  mutation DeleteSeries($id: String!) {
    deleteSeries(id: $id)
  }
`;

export async function getSeriesByBrand(brandId: string): Promise<Series[]> {
  const data = await graphqlClient.request<{ series: Series[] }>(SERIES_QUERY, { brandId });
  return data.series;
}

export async function createSeries(brandId: string, name: string) {
  return graphqlClient.request(CREATE_SERIES_MUTATION, { input: { brandId, name } });
}

export async function deleteSeries(id: string) {
  return graphqlClient.request(DELETE_SERIES_MUTATION, { id });
}
