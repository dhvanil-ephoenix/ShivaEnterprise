'use client';

import { createContext, useContext, useTransition, type ReactNode, type TransitionStartFunction } from 'react';

const OrganizationTransition = createContext<TransitionStartFunction | null>(null);

export function OrganizationTransitionProvider({ children }: { children: ReactNode }) {
  const [pending, startTransition] = useTransition();

  return (
    <OrganizationTransition.Provider value={startTransition}>
      <div className='contents' inert={pending} aria-busy={pending || undefined}>
        {children}
      </div>
      {pending && (
        <div role='status' className='bg-background/95 fixed inset-x-0 top-0 z-[100] border-b px-4 py-3 text-center text-sm'>
          Switching organization…
        </div>
      )}
    </OrganizationTransition.Provider>
  );
}

export function useOrganizationTransition() {
  const startTransition = useContext(OrganizationTransition);
  if (!startTransition) throw new Error('The organization switcher requires its dashboard provider');
  return startTransition;
}
