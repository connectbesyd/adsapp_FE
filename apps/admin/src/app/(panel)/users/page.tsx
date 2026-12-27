'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { type UserFilters, UsersView } from '@/features/people/people-views';
import { useUsers } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';

/** Users (A-12). ?role= opens it filtered, e.g. from the overview's staff tile. */
export default function UsersPage() {
  const params = useSearchParams();
  const [filters, setFilters] = useState<UserFilters>({ q: '', role: (params.get('role') as UserFilters['role']) ?? '', status: '' });
  const debounced = useDebounced(filters, 300);
  const q = useUsers({ ...debounced });
  return (
    <UsersView
      users={q.data?.pages.flatMap((p) => p.users) ?? []}
      filters={filters}
      onFilters={setFilters}
      searching={debounced.q !== filters.q || q.isPlaceholderData}
      closestTo={q.data?.pages[0]?.closest && !q.isPlaceholderData ? debounced.q.trim() : null}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
    />
  );
}
