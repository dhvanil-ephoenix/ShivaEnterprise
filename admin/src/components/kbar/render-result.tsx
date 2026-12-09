import { KBarResults, useMatches } from 'kbar';
import type { ComponentProps } from 'react';
import ResultItem from './result-item';

type Match = Parameters<ComponentProps<typeof KBarResults>['onRender']>[0];

function renderResult(currentRootActionId: string, { item, active }: Match) {
  if (typeof item === 'string') {
    return (
      <div className='text-muted-foreground px-4 pt-3 pb-1 text-xs font-medium tracking-wider uppercase'>
        {item}
      </div>
    );
  }
  return <ResultItem action={item} active={active} currentRootActionId={currentRootActionId} />;
}

export default function RenderResults() {
  const { results, rootActionId } = useMatches();

  if (!results.length) {
    return (
      <div className='text-muted-foreground flex h-full items-center justify-center px-4 text-center text-sm'>
        No results found.
      </div>
    );
  }

  return <KBarResults items={results} onRender={renderResult.bind(null, rootActionId ?? '')} />;
}
