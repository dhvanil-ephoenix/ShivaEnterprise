export type SpecFieldValue = { key: string; value: string };
export type SpecSection = { name: string; fields: SpecFieldValue[] };
export type Media = {
  id: string;
  url: string;
  key: string | null;
  externalUrl: string | null;
  sortOrder: number;
};

export type Product = {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  category: { id: string; name: string };
  sharedFromOrganization?: string | null;
  canSetPublication?: boolean | null;
  brandId: string | null;
  brand: { id: string; name: string } | null;
  seriesId: string | null;
  series: { id: string; name: string } | null;
  variant: string | null;
  horsepower: string | null;
  colours: string[];
  descriptionIntro: string | null;
  specPdfUrl: string | null;
  isPublished: boolean;
  isHot: boolean;
  sortOrder: number;
  images: Media[];
  specSections: SpecSection[];
};

export type ProductFilters = {
  page?: number;
  limit?: number;
  categoryId?: string;
  brandId?: string;
  search?: string;
  isPublished?: boolean;
};

export type ProductsResponse = {
  items: Product[];
  totalCount: number;
};

export type ProductImagePayload = { key?: string; externalUrl?: string };

export type ProductMutationPayload = {
  title: string;
  categoryId: string;
  brandId: string;
  seriesId?: string;
  variant?: string;
  horsepower?: string;
  colours?: string[];
  descriptionIntro?: string;
  specPdfKey?: string;
  isPublished?: boolean;
  images?: ProductImagePayload[];
  specSections?: SpecSection[];
  keepImages?: boolean;
  keepSpecifications?: boolean;
};
