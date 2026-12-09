export interface SpecField {
  key: string;
  value: string;
}

export interface SpecSection {
  name: string;
  fields: SpecField[];
}

export interface CategoryRef {
  title: string;
}

export interface ProductDetail {
  title: string;
  categoryPath: CategoryRef[];
  descriptionIntro?: string;
  imageKeys: string[];
  imageFiles?: string[];
  specPdfKey: string | null;
  specSections: SpecSection[];
}
