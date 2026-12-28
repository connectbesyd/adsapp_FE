'use client';

import { type PaymentStatus } from '@adsapp/shared';
import { useState } from 'react';
import { PaymentsView } from '@/features/money/money-views';
import { adminApi } from '@/lib/api';
import { useListSearch } from '@/lib/list-search';
import { useAct, usePayments } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Payments (A-07). */
export default function PaymentsPage() {
  const [status, setStatus] = useState<'' | PaymentStatus>('');
  const search = useListSearch();
  const q = usePayments(status, search.q);
  const role = useAdminRole()!;
  const act = useAct();
  return (
    <PaymentsView
      payments={q.data?.pages.flatMap((p) => p.payments) ?? []}
      role={role}
      status={status}
      onStatus={setStatus}
      search={search.of(q)}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
      onRefund={async (p, amount, reason) => void (await act(() => adminApi.post(`/admin/payments/${p.id}/refund`, { amount, reason }), ['payments', 'approvals'], 'Refund sent to Razorpay'))}
    />
  );
}
