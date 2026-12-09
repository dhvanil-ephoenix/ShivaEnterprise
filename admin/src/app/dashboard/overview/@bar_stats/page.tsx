import { getDashboardStatsServer } from '@/features/overview/api/service';
import { BarGraph } from '@/features/overview/components/bar-graph';

export default async function BarStats() {
  const stats = await getDashboardStatsServer();
  return <BarGraph data={stats.productsByCategory} />;
}
