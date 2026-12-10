'use client';

import { type InsightRange } from '@adsapp/shared';
import { useState } from 'react';
import { InsightsView } from '@/features/insights/insights-view';
import { useInsights, useOfferStats } from '@/queries/shop';

/** Insights (S-14, S-15). Owner only (@ShopAccess VIEW_INSIGHTS). */
export default function InsightsPage() {
  const [range, setRange] = useState<InsightRange>(30);
  const insights = useInsights(range);
  const stats = useOfferStats(range);
  return (
    <InsightsView
      range={range}
      onRangeChange={setRange}
      insights={insights.data ?? null}
      offerStats={stats.data ?? null}
      state={insights.isPending ? 'loading' : insights.isError ? 'error' : 'ready'}
      refreshing={insights.isPlaceholderData}
      onRetry={() => void insights.refetch()}
    />
  );
}
