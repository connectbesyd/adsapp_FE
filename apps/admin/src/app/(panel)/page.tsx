'use client';

import { type InsightRange } from '@adsapp/shared';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useState } from 'react';
import { OverviewView } from '@/features/overview/overview-view';
import { TrendsView } from '@/features/overview/trends-view';
import { useOverview, useTrends } from '@/lib/queries';

/** Overview (A-03): the tiles, then the graphs. A graph that fails never hides the tiles. */
export default function OverviewPage() {
  const [range, setRange] = useState<InsightRange>(30);
  const q = useOverview();
  const trends = useTrends(range);
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) return <Card><ErrorState onRetry={() => void q.refetch()} /></Card>;
  return (
    <div className="flex flex-col gap-6">
      <OverviewView data={q.data} />
      <TrendsView
        range={range}
        onRangeChange={setRange}
        trends={trends.data ?? null}
        state={trends.data ? 'ready' : trends.isError ? 'error' : 'loading'}
        refreshing={trends.isPlaceholderData}
        onRetry={() => void trends.refetch()}
      />
    </div>
  );
}
