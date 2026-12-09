import { getDashboardStatsServer } from '@/features/overview/api/service';
import { AreaGraph } from '@/features/overview/components/area-graph';

export default async function AreaStats() {
  const stats = await getDashboardStatsServer();
  return <AreaGraph data={stats.productsAddedByMonth} />;
}
