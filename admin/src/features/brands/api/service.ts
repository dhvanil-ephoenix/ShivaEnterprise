// ============================================================
// Brand Service — Data Access Layer
// ============================================================
// This is the ONLY file you modify when connecting to your backend.
// Queries (queries.ts) and components import from here — they never change.
// Current: real NestJS GraphQL backend via graphql-request.
// ============================================================

import { gql } from 'graphql-request';
import { graphqlClient, getServerGraphqlClient } from '@/lib/graphql-client';
import type { Brand, BrandFilters, BrandMutationPayload, BrandsResponse } from './types';

const BRAND_FIELDS = `
  id
  name
  slug
  logoUrl
  isPublished
  canSetPublication
  categories { id name }
  sharedFromOrganization
`;

const BRANDS_QUERY = gql`
  query Brands {
    brands {
      ${BRAND_FIELDS}
    }
  }
`;

const BRAND_LIST_QUERY = gql`
  query BrandList($filter: BrandFilterInput) {
    brandList(filter: $filter) {
      items {
        ${BRAND_FIELDS}
      }
      totalCount
    }
  }
`;

const BRAND_QUERY = gql`
  query Brand($id: String!) {
    brand(id: $id) {
      ${BRAND_FIELDS}
    }
  }
`;

const CREATE_BRAND_MUTATION = gql`
  mutation CreateBrand($input: CreateBrandInput!) {
    createBrand(input: $input) {
      id
    }
  }
`;

const UPDATE_BRAND_MUTATION = gql`
  mutation UpdateBrand($input: UpdateBrandInput!) {
    updateBrand(input: $input) {
      id
    }
  }
`;

const DELETE_BRAND_MUTATION = gql`
  mutation DeleteBrand($id: String!) {
    deleteBrand(id: $id)
  }
`;

export async function getBrands(): Promise<Brand[]> {
  const data = await graphqlClient.request<{ brands: Brand[] }>(BRANDS_QUERY);
  return data.brands.map(brand => ({ ...brand, series: [] }));
}

export async function getBrandsServer(): Promise<Brand[]> {
  const client = await getServerGraphqlClient();
  const data = await client.request<{ brands: Brand[] }>(BRANDS_QUERY);
  return data.brands.map(brand => ({ ...brand, series: [] }));
}

export async function getBrandList(filters: BrandFilters): Promise<BrandsResponse> {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const data = await graphqlClient.request<{ brandList: BrandsResponse }>(BRAND_LIST_QUERY, {
    filter: {
      search: filters.search,
      skip: (page - 1) * limit,
      take: limit
    }
  });
  return { ...data.brandList, items: data.brandList.items.map(brand => ({ ...brand, series: [] })) };
}

export async function getBrandById(id: string): Promise<Brand | null> {
  const data = await graphqlClient.request<{ brand: Brand | null }>(BRAND_QUERY, { id });
  return data.brand ? { ...data.brand, series: [] } : null;
}

/** Server-side variant, forwarding the incoming request's cookie — use inside
 * server components (the Brand view page prefetches with this). */
export async function getBrandByIdServer(id: string): Promise<Brand | null> {
  const client = await getServerGraphqlClient();
  const data = await client.request<{ brand: Brand | null }>(BRAND_QUERY, { id });
  return data.brand ? { ...data.brand, series: [] } : null;
}

/** Server-side variant, forwarding the incoming request's cookie — use inside
 * server components (the Brands listing page prefetches with this). */
export async function getBrandListServer(filters: BrandFilters): Promise<BrandsResponse> {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const client = await getServerGraphqlClient();
  const data = await client.request<{ brandList: BrandsResponse }>(BRAND_LIST_QUERY, {
    filter: {
      search: filters.search,
      skip: (page - 1) * limit,
      take: limit
    }
  });
  return { ...data.brandList, items: data.brandList.items.map(brand => ({ ...brand, series: [] })) };
}

export async function createBrand(data: BrandMutationPayload) {
  return graphqlClient.request(CREATE_BRAND_MUTATION, { input: data });
}

export async function updateBrand(id: string, data: BrandMutationPayload) {
  return graphqlClient.request(UPDATE_BRAND_MUTATION, { input: { id, ...data } });
}

export async function deleteBrand(id: string) {
  return graphqlClient.request(DELETE_BRAND_MUTATION, { id });
}
