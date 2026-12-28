'use client';

import { type ListSearch } from '@/lib/list-search';
import { ClosestNote, SuggestBox, type Suggestion, suggestRows } from './suggest-box';

/** The search box above a list. It suggests from the list's own rows, each `key` once. */
export function ListSearchBox<T>({
  search,
  rows,
  item,
  heading,
  onPick,
  label,
  placeholder,
  className,
}: {
  search: ListSearch;
  rows: T[];
  item: (row: T) => Omit<Suggestion, 'group'>;
  /** Over the suggestions, when the name is spelled right: "Shops". */
  heading: string;
  onPick: (item: Suggestion) => void;
  label: string;
  placeholder: string;
  className?: string;
}) {
  const all = new Map<string, Suggestion>();
  for (const row of rows) {
    const s = item(row);
    if (!all.has(s.key)) all.set(s.key, { ...s, group: search.closest && !search.searching ? 'Did you mean' : heading });
  }
  return (
    <SuggestBox
      aria-label={label}
      placeholder={placeholder}
      maxLength={100}
      value={search.text}
      onChange={search.onText}
      loading={search.searching && search.text.trim() !== ''}
      items={suggestRows([...all.values()], search.text, !search.searching, (s) => `${s.label} ${s.sub ?? ''}`)}
      onPick={onPick}
      className={className}
    />
  );
}

/** Said over rows of the closest names. */
export function SearchNote({ search }: { search: ListSearch }) {
  return <ClosestNote q={search.closest ? search.q : null} />;
}
