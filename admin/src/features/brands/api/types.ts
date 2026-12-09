export type Series = {
  id: string;
  name: string;
  brandId: string;
};

export type Brand = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isPublished: boolean;
  canSetPublication?: boolean | null;
  categories: { id: string; name: string }[];
  sharedFromOrganization?: string | null;
  series: Series[];
};

export type BrandFilters = {
  page?: number;
  limit?: number;
  search?: string;
};

export type BrandsResponse = {
  items: Brand[];
  totalCount: number;
};

export type BrandMutationPayload = {
  name: string;
  categoryIds: string[];
  logoKey?: string | null;
};
