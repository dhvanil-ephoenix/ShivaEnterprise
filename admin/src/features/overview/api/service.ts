import { gql } from 'graphql-request';
import { cache } from 'react';
import { graphqlClient, getServerGraphqlClient } from '@/lib/graphql-client';
import type { DashboardStats } from './types';

const DASHBOARD_STATS_QUERY = gql`
  query DashboardStats {
    dashboardStats {
      totalProducts
      totalBrands
      totalCategories
      productsMissingImages
      productsByCategory {
        id
        name
        count
      }
      productsAddedByMonth {
        month
        count
      }
      recentProducts {
        id
        title
        createdAt
        sharedFromOrganization
        category {
          id
          name
        }
        brand {
          id
          name
        }
      }
    }
  }
`;

export async function getDashboardStats(): Promise<DashboardStats> {
  const data = await graphqlClient.request<{ dashboardStats: DashboardStats }>(
    DASHBOARD_STATS_QUERY
  );
  return { ...data.dashboardStats, totalSeries: 0 };
}

/** Server-side variant, forwarding the incoming request's cookie — use inside
 * server components (every overview parallel-route slot awaits this directly). */
export const getDashboardStatsServer = cache(async (): Promise<DashboardStats> => {
  const client = await getServerGraphqlClient();
  const data = await client.request<{ dashboardStats: DashboardStats }>(DASHBOARD_STATS_QUERY);
  return { ...data.dashboardStats, totalSeries: 0 };
});
