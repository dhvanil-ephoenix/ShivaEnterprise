import { NavGroup } from '@/types';

/**
 * Navigation configuration — drives both the sidebar and the Cmd+K bar.
 * No RBAC in this admin panel (single flat admin role), so nav items don't
 * carry an `access` property.
 */
export const navGroups: NavGroup[] = [
  {
    label: 'Catalog',
    items: [
      {
        title: 'Dashboard',
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: false,
        shortcut: ['d', 'd'],
        items: []
      },
      {
        title: 'Categories',
        url: '/dashboard/categories',
        icon: 'category',
        shortcut: ['c', 'c'],
        isActive: false,
        items: []
      },
      {
        title: 'Products',
        url: '/dashboard/product',
        icon: 'product',
        shortcut: ['p', 'p'],
        isActive: false,
        items: []
      },
      {
        title: 'Brands',
        url: '/dashboard/brands',
        icon: 'brand2',
        shortcut: ['b', 'b'],
        isActive: false,
        items: []
      },
      {
        title: 'Testimonials',
        url: '/dashboard/testimonials',
        icon: 'dashboard',
        isActive: false,
        items: []
      },
      {
        title: 'Blog',
        url: '/dashboard/blog',
        icon: 'post',
        isActive: false,
        items: []
      }
    ]
  }
];
