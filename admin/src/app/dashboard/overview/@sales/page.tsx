import { getDashboardStatsServer } from '@/features/overview/api/service';
import { RecentSales } from '@/features/overview/components/recent-sales';

export default async function Sales() {
  const stats = await getDashboardStatsServer();
  return <RecentSales products={stats.recentProducts} />;
}
