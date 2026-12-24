'use client';

import { type TicketStatus } from '@adsapp/shared';

import { useState } from 'react';
import { AdminTicketsView } from '@/features/people/people-views';
import { useTickets } from '@/lib/queries';

/** Support tickets (A-14). */
export default function TicketsPage() {
  const [status, setStatus] = useState<'' | TicketStatus>('');
  const [assigned, setAssigned] = useState<'' | 'me' | 'unassigned'>('');
  const q = useTickets({ status, assigned });
  return (
    <AdminTicketsView
      tickets={q.data?.pages.flatMap((p) => p.tickets) ?? []}
      status={status}
      onStatus={setStatus}
      assigned={assigned}
      onAssigned={setAssigned}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      loadingMore={q.isFetchingNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
    />
  );
}
