'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export default function DashboardSessionUnavailable() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <main className='mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-3 p-8 text-center'>
      <h1 className='text-xl font-semibold'>Admin service temporarily unavailable</h1>
      <p className='text-muted-foreground'>Try again when the connection is restored.</p>
      <Button
        type='button'
        variant='outline'
        disabled={isPending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {isPending ? 'Retrying…' : 'Try again'}
      </Button>
    </main>
  );
}
