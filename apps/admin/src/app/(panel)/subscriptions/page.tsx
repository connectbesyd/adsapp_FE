'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { GrantSheet } from '@/features/money/grant-sheet';
import { type SubView, SubscriptionsView } from '@/features/money/money-views';
import { adminApi } from '@/lib/api';
import { useListSearch } from '@/lib/list-search';
import { useAct, useSubscriptions } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Subscriptions (A-06). */
export default function SubscriptionsPage() {
  const params = useSearchParams();
  const [view, setView] = useState<SubView>((params.get('view') as SubView) ?? 'all');
  const [granting, setGranting] = useState(false);
  const search = useListSearch();
  const q = useSubscriptions(view, search.q);
  const role = useAdminRole()!;
  const act = useAct();
  return (
    <>
      <SubscriptionsView
        view={view}
        onView={setView}
        search={search.of(q)}
        subs={q.data?.pages.flatMap((p) => p.subscriptions) ?? []}
        role={role}
        state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
        hasMore={!!q.hasNextPage}
        onLoadMore={() => void q.fetchNextPage()}
        onRetry={() => void q.refetch()}
        onExtend={async (s, days, reason) => void (await act(() => adminApi.post(`/admin/subscriptions/${s.id}/extend`, { days, reason }), ['subscriptions', 'approvals', 'shops', 'shop', 'overview'], 'Extended'))}
        onCancel={async (s, reason) => void (await act(() => adminApi.post(`/admin/subscriptions/${s.id}/cancel`, { atPeriodEnd: true, reason }), ['subscriptions', 'approvals', 'shops', 'shop', 'overview'], 'Cancelled at the end of the paid month'))}
        onGrant={() => setGranting(true)}
      />
      <GrantSheet open={granting} onClose={() => setGranting(false)} />
    </>
  );
}
