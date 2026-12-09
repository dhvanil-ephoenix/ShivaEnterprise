export type CategoryProductCount = { id: string; name: string; count: number };
export type MonthlyProductCount = { month: string; count: number };

export type RecentProduct = {
  id: string;
  title: string;
  createdAt: string;
  category: { id: string; name: string };
  brand: { id: string; name: string } | null;
  sharedFromOrganization?: string | null;
};

export type DashboardStats = {
  totalProducts: number;
  totalBrands: number;
  totalCategories: number;
  totalSeries: number;
  productsMissingImages: number;
  productsByCategory: CategoryProductCount[];
  productsAddedByMonth: MonthlyProductCount[];
  recentProducts: RecentProduct[];
};
