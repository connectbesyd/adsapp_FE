'use client';

import { type Approval } from '@adsapp/shared';
import { useState } from 'react';
import { ApprovalsView } from '@/features/money/money-views';
import { adminApi } from '@/lib/api';
import { useAct, useApprovals } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Approvals (A-15). */
export default function ApprovalsPage() {
  const [status, setStatus] = useState<Approval['status']>('pending');
  const q = useApprovals(status);
  const role = useAdminRole()!;
  const act = useAct();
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
      role={role}
      onDecide={async (a, approve, note) => void (await act(() => adminApi.post(`/admin/approvals/${a.id}/${approve ? 'approve' : 'reject'}`, { note: note || null }), ['approvals', 'overview', 'payments', 'subscriptions', 'moderation', 'event-moderation', 'shops', 'shop'], approve ? 'Approved' : 'Rejected'))}
    />
  );
}
