'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { OverviewView } from '@/features/overview/overview-view';
import { useOverview } from '@/lib/queries';

/** Overview (A-03). */
export default function OverviewPage() {
  const q = useOverview();
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) return <Card><ErrorState onRetry={() => void q.refetch()} /></Card>;
  return <OverviewView data={q.data} />;
}
