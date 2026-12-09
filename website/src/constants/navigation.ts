import { categoryPath } from '@/lib/catalog-navigation';

export interface NavLinkItem {
  href: string;
  labelKey: string;
  hasDropdown?: boolean;
}

export const MAIN_NAV_LINKS: readonly NavLinkItem[] = [
  { href: '/', labelKey: 'navbar.home' },
  { href: '/products', labelKey: 'navbar.products', hasDropdown: true },
  { href: '/brands', labelKey: 'navbar.brands' },
  { href: '/about', labelKey: 'navbar.about_us' },
  { href: '/blogs', labelKey: 'blog.nav' },
  { href: '/contact', labelKey: 'navbar.contact' },
] as const;
export interface FooterLinkItem {
  href: string;
  labelKey: string;
}

export interface FooterColumn {
  titleKey: string;
  links: readonly FooterLinkItem[];
  viewAll?: {
    href: string;
    labelKey: string;
  };
}

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    titleKey: 'footer.columns.catalog_title',
    links: [
      { href: categoryPath('excavator'), labelKey: 'footer.columns.excavators' },
      { href: categoryPath('backhoe-loader'), labelKey: 'footer.columns.backhoe_loaders' },
      { href: categoryPath('tractor'), labelKey: 'footer.columns.agricultural_tractors' },
      { href: categoryPath('harvestor'), labelKey: 'footer.columns.combine_harvesters' },
    ],
    viewAll: {
      href: '/products',
      labelKey: 'footer.columns.view_all_machinery',
    },
  },
  {
    titleKey: 'footer.columns.company_title',
    links: [
      { href: '/about#about-company', labelKey: 'footer.columns.about_company' },
      { href: '/about#solutions', labelKey: 'footer.columns.machinery_services' },
      { href: '/blogs', labelKey: 'blog.nav' },
    ],
  },
  {
    titleKey: 'footer.columns.quick_links_title',
    links: [
      { href: '/#details', labelKey: 'footer.columns.popular_machinery' },
      { href: '/contact#contact-form', labelKey: 'footer.columns.request_instant_quote' },
      { href: '/privacy', labelKey: 'footer.columns.privacy_policy' },
      { href: '/terms', labelKey: 'footer.columns.terms_conditions' },
    ],
  },
] as const;
