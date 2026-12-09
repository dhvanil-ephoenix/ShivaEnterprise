export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
}

export function brandDirectoryCardId(slug: string) {
  return `brand-${slug}`;
}

type LiveBrand = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
};

/** The backend/admin catalog is the single source of truth for website brands. */
export function getBrandItems(liveBrands?: readonly LiveBrand[] | null): BrandItem[] {
  return (liveBrands ?? []).map((brand) => ({
    id: brand.id,
    name: brand.name,
    slug: brand.slug || brand.id,
    logo: brand.logoUrl || null,
  }));
}
