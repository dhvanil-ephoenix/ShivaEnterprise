// ============================================================
// Product Service — Data Access Layer
// ============================================================
// This is the ONLY file you modify when connecting to your backend.
// Queries (queries.ts) and components import from here — they never change.
// Current: real NestJS GraphQL backend via graphql-request.
// ============================================================

import { gql } from 'graphql-request';
import { graphqlClient, getServerGraphqlClient } from '@/lib/graphql-client';
import type { Product, ProductFilters, ProductMutationPayload, ProductsResponse } from './types';

const PRODUCT_FIELDS = `
  id
  title
  slug
  categoryId
  category { id name }
  sharedFromOrganization
  canSetPublication
  brandId
  brand { id name }
  seriesId
  series { id name }
  variant
  horsepower
  colours
  descriptionIntro
  specPdfUrl
  isPublished
  isHot
  sortOrder
  images { id url key externalUrl sortOrder }
  specSections { name fields { key value } }
`;

const PRODUCT_LIST_FIELDS = `
  id
  title
  categoryId
  category { id name }
  sharedFromOrganization
  canSetPublication
  brand { id name }
  series { id name }
  horsepower
  isPublished
  isHot
  sortOrder
  images { id url }
`;

const PRODUCTS_QUERY = gql`
  query Products($filter: ProductFilterInput) {
    products(filter: $filter) {
      items {
        ${PRODUCT_LIST_FIELDS}
      }
      totalCount
    }
  }
`;

const PRODUCT_QUERY = gql`
  query Product($id: String!, $includeShared: Boolean!) {
    product(id: $id, includeShared: $includeShared) {
      ${PRODUCT_FIELDS}
    }
  }
`;

const CREATE_PRODUCT_MUTATION = gql`
  mutation CreateProduct($input: CreateProductInput!) {
    createProduct(input: $input) {
      id
    }
  }
`;

const UPDATE_PRODUCT_MUTATION = gql`
  mutation UpdateProduct($input: UpdateProductInput!) {
    updateProduct(input: $input) {
      id
    }
  }
`;

const DELETE_PRODUCT_MUTATION = gql`
  mutation DeleteProduct($id: String!) {
    deleteProduct(id: $id)
  }
`;

export async function getProducts(filters: ProductFilters): Promise<ProductsResponse> {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const data = await graphqlClient.request<{ products: ProductsResponse }>(PRODUCTS_QUERY, {
    filter: {
      includeSpecifications: false,
      includeShared: true,
      categoryId: filters.categoryId,
      isPublished: filters.isPublished,
      brandId: filters.brandId,
      search: filters.search,
      skip: (page - 1) * limit,
      take: limit
    }
  });
  return data.products;
}

export async function getProductById(id: string, includeShared = false): Promise<Product | null> {
  const data = await graphqlClient.request<{ product: Product | null }>(PRODUCT_QUERY, { id, includeShared });
  return data.product;
}

/** Server-side variants, forwarding the incoming request's cookie — use inside
 * server components (the Products listing page and the product-detail route
 * both prefetch with these). */
export async function getProductsServer(filters: ProductFilters): Promise<ProductsResponse> {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const client = await getServerGraphqlClient();
  const data = await client.request<{ products: ProductsResponse }>(PRODUCTS_QUERY, {
    filter: {
      includeSpecifications: false,
      includeShared: true,
      categoryId: filters.categoryId,
      isPublished: filters.isPublished,
      brandId: filters.brandId,
      search: filters.search,
      skip: (page - 1) * limit,
      take: limit
    }
  });
  return data.products;
}

export async function getProductByIdServer(id: string, includeShared = false): Promise<Product | null> {
  const client = await getServerGraphqlClient();
  const data = await client.request<{ product: Product | null }>(PRODUCT_QUERY, { id, includeShared });
  return data.product;
}

export async function createProduct(data: ProductMutationPayload) {
  return graphqlClient.request(CREATE_PRODUCT_MUTATION, { input: data });
}

export async function updateProduct(id: string, data: ProductMutationPayload) {
  return graphqlClient.request(UPDATE_PRODUCT_MUTATION, { input: { id, ...data } });
}

export async function deleteProduct(id: string) {
  return graphqlClient.request(DELETE_PRODUCT_MUTATION, { id });
}

export async function getHotProducts() {
  const client = typeof window === 'undefined' ? await getServerGraphqlClient() : graphqlClient;
  const { products } = await client.request<{
    products: { items: Pick<Product, 'id' | 'title'>[]; totalCount: number };
  }>(gql`
    query HotProducts {
      products(filter: { isHot: true, includeSpecifications: false }) {
        items { id title }
        totalCount
      }
    }
  `);
  return products;
}

export async function setProductHot(id: string, hot: boolean, replaceId?: string) {
  return graphqlClient.request<{ setProductHot: boolean }>(gql`
    mutation SetProductHot($id: String!, $hot: Boolean!, $replaceId: String) {
      setProductHot(id: $id, hot: $hot, replaceId: $replaceId)
    }
  `, { id, hot, replaceId });
}
