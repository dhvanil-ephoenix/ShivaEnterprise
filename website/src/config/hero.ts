export interface HeroSlide {
  id: number;
  slideKey: string;
  image: string;
  imageLabelKey: string;
}

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: 1,
    slideKey: 'home.hero.slide1',
    imageLabelKey: 'home.hero.image_tractor',
    image: '/images/hero/slide-1-tractor-ground-hd.webp',
  },
  {
    id: 2,
    slideKey: 'home.hero.slide2',
    imageLabelKey: 'home.hero.image_excavator',
    image: '/images/hero/slide-2-excavator-ground-hd.webp',
  },
  {
    id: 3,
    slideKey: 'home.hero.slide3',
    imageLabelKey: 'home.hero.image_harvester',
    image: '/images/hero/slide-3-harvester-ground-hd.webp',
  },
] as const;

export interface HeroStat {
  value: string;
  labelKey: string;
  shortLabelKey: string;
}

export const HERO_STATS: readonly HeroStat[] = [
  { value: '20+', labelKey: 'home.hero.countries_served', shortLabelKey: 'home.hero.countries_served_short' },
  { value: '500+', labelKey: 'home.hero.machines_supplied', shortLabelKey: 'home.hero.machines_supplied_short' },
  { value: '100+', labelKey: 'home.hero.global_clients', shortLabelKey: 'home.hero.global_clients_short' },
  { value: '100%', labelKey: 'home.hero.genuine_products', shortLabelKey: 'home.hero.genuine_products_short' },
] as const;
