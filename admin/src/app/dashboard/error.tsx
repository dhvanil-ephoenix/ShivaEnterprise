'use client';

import { useTransition } from 'react';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  const { reset: resetQueries } = useQueryErrorResetBoundary();
  const [isPending, startTransition] = useTransition();

  function retry() {
    startTransition(() => {
      resetQueries();
      reset();
    });
  }

  return (
    <main className='mx-auto flex min-h-[40vh] max-w-xl flex-col items-center justify-center gap-3 p-8 text-center'>
      <h2 className='text-xl font-semibold'>This section could not load</h2>
      <p className='text-muted-foreground'>The service may be reconnecting. Your saved data is safe; try again in a moment.</p>
      <Button type='button' onClick={retry} disabled={isPending}>
        {isPending ? 'Retrying…' : 'Try again'}
      </Button>
    </main>
  );
}
