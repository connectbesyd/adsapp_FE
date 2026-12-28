'use client';

import { type Approval } from '@adsapp/shared';
import { useState } from 'react';
import { ApprovalsView } from '@/features/money/approvals-view';
import { useDecide } from '@/lib/decide';
import { useListSearch } from '@/lib/list-search';
import { useApprovals } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Approvals (A-15). */
export default function ApprovalsPage() {
  const [status, setStatus] = useState<Approval['status']>('pending');
  const search = useListSearch();
  const q = useApprovals(status, search.q);
  const role = useAdminRole()!;
  const decide = useDecide();
  return (
    <ApprovalsView
      approvals={q.data?.pages.flatMap((p) => p.approvals) ?? []}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      onRetry={() => void q.refetch()}
      hasMore={!!q.hasNextPage}
      loadingMore={q.isFetchingNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      status={status}
      onStatus={setStatus}
      search={search.of(q)}
      role={role}
      onDecide={decide}
    />
  );
}
