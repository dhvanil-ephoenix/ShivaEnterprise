'use client';

/**
 * No RBAC in this admin panel (single flat admin role) — these hooks exist only
 * so app-sidebar.tsx and kbar/index.tsx keep a stable interface; they pass the
 * nav config through unchanged.
 */

import type { NavItem, NavGroup } from '@/types';

export function useFilteredNavItems(items: NavItem[]) {
  return items;
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  return groups;
}
