'use client';

import { useState } from 'react';
import { useDebounced } from './use-debounced';

/** The search of one list, as its page has it. */
export interface ListSearch {
  /** In the box now. */
  text: string;
  onText: (text: string) => void;
  /** What the list was asked for. */
  q: string;
  /** The rows on the screen are still those of the search before. */
  searching: boolean;
  /** Nothing matched `q`: the rows are those of the closest names. */
  closest: boolean;
}

/** Typed text for a list, sent when the typing stops. `of` adds what the list's query answered. */
export function useListSearch() {
  const [text, onText] = useState('');
  const typed = text.trim();
  const q = useDebounced(typed, 300);
  const of = (list: { isPlaceholderData: boolean; data?: { pages: { closest?: true }[] } }): ListSearch => ({
    text,
    onText,
    q,
    searching: q !== typed || list.isPlaceholderData,
    closest: !list.isPlaceholderData && !!q && !!list.data?.pages[0]?.closest,
  });
  return { q, of };
}

/** Keeps a list's rows while a new search loads, but never shows one tab's rows under another. */
export const keepWithin =
  (tab: string) =>
  <T,>(before: T | undefined, query: { queryKey: readonly unknown[] } | undefined): T | undefined =>
    query?.queryKey[1] === tab ? before : undefined;

/** For the empty list: what was searched, and `elsewhere` to look when a tab or filter hides the rest. */
export function nothingFound(search: ListSearch, usual: string, elsewhere?: string): { title: string; body?: string } {
  if (search.searching) return { title: 'Searching…' };
  if (!search.q) return { title: usual };
  return { title: `Nothing found for “${search.q}”`, body: elsewhere };
}
