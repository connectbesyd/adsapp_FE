'use client';

import { indiaDate } from '@adsapp/shared';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useState } from 'react';
import { toast } from 'sonner';
import { type GroupBy, RevenueView } from '@/features/money/money-views';
import { errorMessage, isApiError } from '@adsapp/api';
import { downloadRevenueCsv, useRevenue } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Revenue (A-08). Default: this month (India time). */
export default function RevenuePage() {
  const today = indiaDate();
  const [groupBy, setGroupBy] = useState<GroupBy>('day');
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today });
  const [table, setTable] = useState(false);
  const role = useAdminRole()!;
  const q = useRevenue({ groupBy, ...range });
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) {
    // A refused range (e.g. "from" after "to") hides the date boxes with the page,
    // so "Try again" goes back to this month instead of sending the same range.
    const badRange = isApiError(q.error, 'VALIDATION_FAILED');
    return (
      <Card>
        <ErrorState
          body={errorMessage(q.error)}
          onRetry={() => (badRange ? setRange({ from: `${today.slice(0, 8)}01`, to: today }) : void q.refetch())}
        />
      </Card>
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
      role={role}
      onExport={() => void downloadRevenueCsv({ groupBy, ...range }).catch((e: unknown) => toast.error(errorMessage(e)))}
      showTable={table}
      onShowTable={setTable}
    />
  );
}
