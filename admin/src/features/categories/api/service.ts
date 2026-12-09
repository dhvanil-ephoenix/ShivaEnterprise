import { gql } from 'graphql-request';
import { graphqlClient, getServerGraphqlClient } from '@/lib/graphql-client';
import type {
  CategoriesResponse,
  Category,
  CategoryDeletionPreview,
  CategoryFilters,
  CategoryMutationPayload,
  CategorySharingOptions
} from './types';
import type { CategoryOption } from './types';

export async function getCategoryOptions(): Promise<CategoryOption[]> {
  const client = typeof window === 'undefined' ? await getServerGraphqlClient() : graphqlClient;
  const data = await client.request<{ categoryOptions: CategoryOption[] }>(
    'query CategoryOptions { categoryOptions { id name } }'
  );
  return data.categoryOptions;
}

export async function getCategorySharingOptions(
  categoryId?: string
): Promise<CategorySharingOptions> {
  const data = await graphqlClient.request<{ categorySharingOptions: CategorySharingOptions }>(
    gql`
      query CategorySharingOptions($categoryId: String) {
        categorySharingOptions(categoryId: $categoryId) {
          available
          organizations {
            id
            name
            slug
          }
          selectedOrganizationIds
          canManageSharing
          sharedFromOrganization {
            id
            name
            slug
          }
        }
      }
    `,
    { categoryId }
  );
  return data.categorySharingOptions;
}

export async function moveCategory(pair: { earlierId: string; laterId: string }) {
  const result = await graphqlClient.request<{ moveCategory: boolean }>(
    gql`
      mutation MoveCategory($earlierId: String!, $laterId: String!) {
        moveCategory(earlierId: $earlierId, laterId: $laterId)
      }
    `,
    pair
  );
  return result.moveCategory;
}

const CATEGORY_FIELDS = `
  id
  name
  slug
  description
  sortOrder
  isPublished
  imageUrl
  productCount
`;

const CATEGORY_LIST_QUERY = gql`
  query CategoryList($filter: CategoryFilterInput) {
    categoryList(filter: $filter) {
      items {
        ${CATEGORY_FIELDS}
      }
      totalCount
    }
  }
`;

const CATEGORY_QUERY = gql`
  query GetCategory($id: String!) {
    category(id: $id) {
      ${CATEGORY_FIELDS}
    }
  }
`;

const CREATE_CATEGORY_MUTATION = gql`
  mutation CreateCategory($input: CreateCategoryInput!) {
    createCategory(input: $input) {
      id
    }
  }
`;

const UPDATE_CATEGORY_MUTATION = gql`
  mutation UpdateCategory($input: UpdateCategoryInput!) {
    updateCategory(input: $input) {
      id
    }
  }
`;

const DELETE_CATEGORY_MUTATION = gql`
  mutation DeleteCategory($id: String!, $previewToken: String!) {
    deleteCategory(id: $id, previewToken: $previewToken)
  }
`;

export async function getCategoryList(filters: CategoryFilters): Promise<CategoriesResponse> {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const data = await graphqlClient.request<{ categoryList: CategoriesResponse }>(
    CATEGORY_LIST_QUERY,
    {
      filter: {
        search: filters.search,
        isPublished: filters.isPublished,
        skip: (page - 1) * limit,
        take: limit
      }
    }
  );
  return data.categoryList;
}

/** Server-side variant, forwarding the incoming request's cookie — use inside
 * server components (the Categories listing page prefetches with this). */
export async function getCategoryListServer(filters: CategoryFilters): Promise<CategoriesResponse> {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const client = await getServerGraphqlClient();
  const data = await client.request<{ categoryList: CategoriesResponse }>(CATEGORY_LIST_QUERY, {
    filter: {
      search: filters.search,
      isPublished: filters.isPublished,
      skip: (page - 1) * limit,
      take: limit
    }
  });
  return data.categoryList;
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const data = await graphqlClient.request<{ category: Category | null }>(CATEGORY_QUERY, { id });
  return data.category;
}

/** Server-side variant, forwarding the incoming request's cookie — use inside
 * server components (the Category view page prefetches with this). */
export async function getCategoryByIdServer(id: string): Promise<Category | null> {
  const client = await getServerGraphqlClient();
  const data = await client.request<{ category: Category | null }>(CATEGORY_QUERY, { id });
  return data.category;
}

export async function createCategory(data: CategoryMutationPayload) {
  return graphqlClient.request(CREATE_CATEGORY_MUTATION, { input: data });
}

export async function updateCategory(id: string, data: CategoryMutationPayload) {
  return graphqlClient.request(UPDATE_CATEGORY_MUTATION, { input: { id, ...data } });
}

export async function getCategoryDeletionPreview(id: string) {
  const data = await graphqlClient.request<{ categoryDeletionPreview: CategoryDeletionPreview }>(
    gql`
      query PreviewCategoryDeletion($id: String!) {
        categoryDeletionPreview(id: $id) {
          token
          category {
            id
            name
          }
          products {
            id
            title
            categoryId
          }
        }
      }
    `,
    { id }
  );
  return data.categoryDeletionPreview;
}

export async function deleteCategory(id: string, previewToken: string) {
  return graphqlClient.request(DELETE_CATEGORY_MUTATION, { id, previewToken });
}
