export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sortOrder: number;
  isPublished: boolean;
  imageUrl: string | null;
  productCount: number;
};

export type CategoryFilters = {
  page?: number;
  limit?: number;
  search?: string;
  isPublished?: boolean;
};

export type CategoryOption = { id: string; name: string };

export type CategoriesResponse = {
  items: Category[];
  totalCount: number;
};

export type CategoryMutationPayload = {
  name: string;
  description?: string | null;
  imageKey?: string | null;
  shareToOrganizationIds?: string[];
};

export type CategorySharingOptions = {
  available: boolean;
  organizations: { id: string; name: string; slug: string }[];
  selectedOrganizationIds: string[];
  canManageSharing: boolean;
  sharedFromOrganization: { id: string; name: string; slug: string } | null;
};

export type CategoryDeletionPreview = {
  token: string;
  category: CategoryOption;
  products: { id: string; title: string; categoryId: string }[];
};
