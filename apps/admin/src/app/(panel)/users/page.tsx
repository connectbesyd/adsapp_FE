'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { type UserFilters, UsersView } from '@/features/people/people-views';
import { useUsers } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';

/** Users (A-12). */
export default function UsersPage() {
  const router = useRouter();
  const [filters, setFilters] = useState<UserFilters>({ q: '', role: '', status: '' });
  const q = useUsers({ ...useDebounced(filters, 300) });
  return (
    <UsersView
      users={q.data?.pages.flatMap((p) => p.users) ?? []}
      filters={filters}
      onFilters={setFilters}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
      onOpen={(u) => router.push(`/users/${u.id}`)}
    />
  );
}
