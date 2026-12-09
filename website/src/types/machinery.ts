export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
}

export interface ProductImage {
  id: string;
  url: string;
  key: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  previousSlugs?: string[];
  sortOrder?: number;
  isHot?: boolean;
  horsepower?: string | null;
  variant?: string | null;
  colours?: string[];
  series?: { id: string; name: string; } | null;
  specPdfUrl?: string | null;
  descriptionIntro?: string | null;
  images: ProductImage[];
  category?: {
    id: string;
    name: string;
    slug?: string;
  } | null;
  brand?: {
    id: string;
    name: string;
    slug?: string;
  } | null;
}

export interface CategoryWithCount extends Category {
  parentId?: string | null;
  sortOrder?: number;
  productCount: number;
  imageUrl?: string | null;
  subcategories?: CategoryWithCount[];
}

export interface SpecField {
  key: string;
  value: string;
}

export interface SpecSection {
  name: string;
  fields: SpecField[];
}

export interface DetailedProduct extends Product {
  specSections?: SpecSection[];
  href?: string;
}
