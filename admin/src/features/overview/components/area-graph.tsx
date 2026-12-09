'use client';

import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import type { MonthlyProductCount } from '../api/types';

const chartConfig = {
  count: {
    label: 'Products added',
    color: 'var(--chart-1)'
  }
} satisfies ChartConfig;

export function AreaGraph({ data }: { data: MonthlyProductCount[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Products Added</CardTitle>
        <CardDescription>New catalog entries over the last 6 months</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <AreaChart accessibilityLayer data={data}>
            <CartesianGrid vertical={false} strokeDasharray='3 3' />
            <XAxis dataKey='month' tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Area
              dataKey='count'
              type='natural'
              fill='var(--color-count)'
              fillOpacity={0.4}
              stroke='var(--color-count)'
              strokeWidth={1.5}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
