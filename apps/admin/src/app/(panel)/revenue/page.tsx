'use client';

import { indiaDate } from '@adsapp/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { NotForRole, PageFailed, PageLoading } from '@/components/page-state';
import { type GroupBy, RevenueView } from '@/features/money/money-views';
import { errorMessage, isApiError } from '@adsapp/api';
import { downloadRevenueCsv, useRevenue } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Revenue (A-08). What the company earns in all is not for support (28 Dec 2026); single payments are. */
export default function RevenuePage() {
  const role = useAdminRole();
  if (!role) return null;
  return role === 'support' ? <NotForRole title="Revenue" body="Managers and above see what the company earns. Single payments are under Payments." /> : <Revenue />;
}

/** Default: this month (India time). */
function Revenue() {
  const today = indiaDate();
  const [groupBy, setGroupBy] = useState<GroupBy>('day');
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today });
  const [table, setTable] = useState(false);
  const q = useRevenue({ groupBy, ...range });
  if (q.isPending) return <PageLoading title="Revenue" />;
  if (q.isError) {
    // A refused range (e.g. "from" after "to") hides the date boxes with the page,
    // so "Try again" goes back to this month instead of sending the same range.
    const badRange = isApiError(q.error, 'VALIDATION_FAILED');
    return (
      <PageFailed
        title="Revenue"
        body={errorMessage(q.error)}
        onRetry={() => (badRange ? setRange({ from: `${today.slice(0, 8)}01`, to: today }) : void q.refetch())}
      />
    );
  }
  return (
    <RevenueView
      report={q.data}
      groupBy={groupBy}
      onGroupBy={setGroupBy}
      from={range.from}
      to={range.to}
      onRange={(from, to) => setRange({ from, to })}
      onExport={() => void downloadRevenueCsv({ groupBy, ...range }).catch((e: unknown) => toast.error(errorMessage(e)))}
      showTable={table}
      onShowTable={setTable}
    />
  );
}
