import { IconBuildingFactory2, IconSeeding } from '@tabler/icons-react';

export type Group = 'construction' | 'agriculture';
export type Tab = 'all' | Group;

export interface CategoryItem {
  name: string;
  slug: string;
  group: Group;
  imageUrl: string | null;
}

export const GROUP_LABEL: Record<Group, { labelKey: string; }> = {
  construction: { labelKey: 'categories.groups.construction' },
  agriculture: { labelKey: 'categories.groups.agriculture' },
};

export const TABS = [
  { id: 'construction', labelKey: 'categories.tabs.construction', icon: IconBuildingFactory2 },
  { id: 'agriculture', labelKey: 'categories.tabs.agriculture', icon: IconSeeding },
] as const;
