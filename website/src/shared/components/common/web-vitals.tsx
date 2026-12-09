'use client';

import { useReportWebVitals } from 'next/web-vitals';
import { recordSiteEvent } from '@/lib/site-events';

type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

function report(metric: Metric) {
  if (['LCP', 'INP', 'CLS'].includes(metric.name)) {
    recordSiteEvent('web_vital', { metric: metric.name, value: metric.value, rating: metric.rating, metric_id: metric.id });
  }
}

export function WebVitals() {
  useReportWebVitals(report);
  return null;
}
