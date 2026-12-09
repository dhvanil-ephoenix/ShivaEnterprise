export interface AboutStatConfig {
  value: string;
  labelKey: string;
}

export interface AboutStrengthConfig {
  anchorId: string;
  iconName: 'certificate' | 'shield-check' | 'tools' | 'truck-delivery';
  titleKey: string;
  descKey: string;
}

export interface AboutHighlightConfig {
  titleKey: string;
  descKey: string;
}

export const ABOUT_STATS: readonly AboutStatConfig[] = [
  { value: '20+', labelKey: 'about.years_of_trust', },
  { value: '18+', labelKey: 'about.global_brand_partners', },
  { value: '150+', labelKey: 'about.machinery_models', },
  { value: '10,000+', labelKey: 'about.farmers_clients_served', },
] as const;

export const ABOUT_HIGHLIGHTS: readonly AboutHighlightConfig[] = [
  {
    titleKey: 'about.k_18_authorized_global_brands',
    descKey: 'about.official_dealership_for_kubota_mahi',
  },
  {
    titleKey: 'about.central_spares_warehouse',
    descKey: 'about.over_5000_oem_spare_parts_ready_for',
  },
  {
    titleKey: 'about.expert_technical_delivery_support',
    descKey: 'about.product_specialists_assisting_with_',
  },
] as const;

export const ABOUT_STRENGTHS: readonly AboutStrengthConfig[] = [
  {
    anchorId: 'dealerships',
    iconName: 'certificate',
    titleKey: 'about.authorized_dealership',
    descKey: 'about.direct_authorized_distributor_for_t',
  },
  {
    anchorId: 'oem-spares',
    iconName: 'shield-check',
    titleKey: 'about.k_100_genuine_oem_spares',
    descKey: 'about.massive_in-house_inventory_of_authe',
  },
  {
    anchorId: 'warranty-support',
    iconName: 'tools',
    titleKey: 'about.authorized_warranty_support',
    descKey: 'about.direct_manufacturer_warranty_covera',
  },
  {
    anchorId: 'global-export',
    iconName: 'truck-delivery',
    titleKey: 'about.global_export_subsidy_help',
    descKey: 'about.seamless_pan-india_and_internationa',
  },
] as const;

export interface LuminaSlideConfig {
  id: string;
  slideKey: string;
  media: string;
  compressedName: string;
}

export const LUMINA_SLIDES: readonly LuminaSlideConfig[] = [
  {
    id: 'tractors',
    slideKey: 'about.lumina.slide2',
    media: '/images/hero/slide-1-tractor-hd.webp',
    compressedName: 'slide-1-tractor',
  },
  {
    id: 'loaders',
    slideKey: 'about.lumina.slide3',
    media: '/images/hero/slide-2-loader-hd.webp',
    compressedName: 'slide-2-loader',
  },
  {
    id: 'excavators',
    slideKey: 'about.lumina.slide4',
    media: '/images/hero/slide-3-loader-hd.webp',
    compressedName: 'slide-3-loader',
  },
  {
    id: 'fleet',
    slideKey: 'about.lumina.slide5',
    media: '/images/next-gen/next-gen-banner-hd.webp',
    compressedName: 'next-gen-banner',
  },
  {
    id: 'export',
    slideKey: 'about.lumina.slide6',
    media: '/images/farm-tractor-banner-hd.webp',
    compressedName: 'farm-tractor-banner',
  },
] as const;

export interface LuminaSlide {
  title: string;
  description: string;
  media: string;
  compressedName?: string;
  categoryTag?: string;
}

