'use client';

import { type InsightRange } from '@adsapp/shared';
import { useState } from 'react';
import { PageFailed, PageLoading } from '@/components/page-state';
import { OverviewView } from '@/features/overview/overview-view';
import { TrendsView } from '@/features/overview/trends-view';
import { useOverview, useTrends } from '@/lib/queries';

/** The totals' graphs always show 30 days; the range below is for the graphs under it. */
const TOTALS_RANGE = 30;

/** Overview (A-03): the tiles, then the graphs. A graph that fails never hides the tiles. */
export default function OverviewPage() {
  const [range, setRange] = useState<InsightRange>(TOTALS_RANGE);
  const q = useOverview();
  const trends = useTrends(range);
  // The same request as `trends` until another range is picked.
  const month = useTrends(TOTALS_RANGE);
  if (q.isPending) return <PageLoading title="Overview" />;
  if (q.isError) return <PageFailed title="Overview" onRetry={() => void q.refetch()} />;
  return (
    <div className="flex flex-col gap-6">
      <OverviewView data={q.data} month={month.data ?? (month.isError ? null : undefined)} />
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
