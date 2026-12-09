'use client';

import { QueryClientProvider, QueryErrorResetBoundary } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { getQueryClient, makeQueryClient } from '@/lib/query-client';
import { useState, type ReactNode } from 'react';

export default function QueryProvider({ children, isolated = false }: { children: ReactNode; isolated?: boolean }) {
  const [queryClient] = useState(() => isolated ? makeQueryClient() : getQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <QueryErrorResetBoundary>{children}</QueryErrorResetBoundary>
      {!isolated && process.env.NODE_ENV === 'development' && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
