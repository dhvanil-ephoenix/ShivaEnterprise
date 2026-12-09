'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLiveContent } from '@/shared/hooks/use-live-content';

export function BlogArticleRefresh({ revision }: { revision: string }) {
  const router = useRouter();
  const latest = useLiveContent('/api/blog?view=revision', revision);

  useEffect(() => {
    if (latest !== revision) router.refresh();
  }, [latest, revision, router]);

  return null;
}
