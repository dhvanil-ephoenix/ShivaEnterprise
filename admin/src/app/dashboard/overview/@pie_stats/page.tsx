import { getDashboardStatsServer } from '@/features/overview/api/service';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default async function Stats() {
  const stats = await getDashboardStatsServer();
  return <PieGraph data={stats.productsByCategory} />;
}
