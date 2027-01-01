'use client';

import { cn, filterChip } from '@adsapp/ui';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { SortChip, type SortOption } from '@/components/sort-chip';
import { useCanBuy } from '@/lib/native';
import { type ListSort } from '@/queries/community';

const SORTS: SortOption<ListSort>[] = [
  { value: 'popular', label: 'Popular', hint: 'Most liked events first' },
  { value: 'distance', label: 'Nearest', hint: 'Closest events first' },
  { value: 'newest', label: 'Newest', hint: 'Latest events first' },
];

/**
 * The events page's chip row, styled like home's FeedFilterBar (19 Dec 2026). On phones
 * "Add post" sits next to Sort by (22 Dec 2026). "My events" is on the Profile page only (owner,
 * 30 Dec 2026).
 */
export function EventFilterBar({
  sort,
  onSort,
}: {
  sort: ListSort;
  onSort: (s: ListSort) => void;
}) {
  // Posting an event is paid for, so the phone apps don't offer it.
  const canBuy = useCanBuy();

  return (
    <div
      role="toolbar"
      aria-label="Filter events"
      className="-mx-1 flex scrollbar-none gap-2 overflow-x-auto px-1 py-0.5"
    >
      <SortChip
        options={SORTS}
        usual="popular"
        value={sort}
        onChange={onSort}
        // Phones: the buttons fill the row, as wide as the search bar (22 Dec 2026).
        className="max-sm:flex-auto max-sm:justify-center"
      />
      {canBuy && (
        <Link
          href="/events/new"
          className={cn(
            filterChip(),
            'border-primary bg-primary hover:bg-primary-hover flex-auto justify-center text-white sm:hidden',
          )}
        >
          <Plus className="size-4" aria-hidden />
          Add post
        </Link>
      )}
    </div>
  );
}
