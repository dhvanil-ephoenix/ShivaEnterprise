import { queryOptions } from '@tanstack/react-query';
import { getBlogCards, getBlogEdition } from './service';
import type { EditionSection } from './types';

export const blogCardsOptions = queryOptions({
  queryKey: ['blog', 'cards'],
  queryFn: getBlogCards,
  staleTime: 30_000,
});

export const blogEditionOptions = (section: EditionSection) => queryOptions({
  queryKey: ['blog', 'edition', section],
  queryFn: () => getBlogEdition(section),
  staleTime: 30_000,
});
