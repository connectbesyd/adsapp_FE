'use client';

import { type InsightRange, type OfferStatsList, type ShopInsights } from '@adsapp/shared';
import { Card, CardHeader, cn, EmptyState, ErrorState, Segmented, Skeleton, Switch } from '@adsapp/ui';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { LockedMetric, MetricChart } from './metric-chart';

const METRICS: { key: keyof ShopInsights['metrics']; title: string }[] = [
  { key: 'visitors', title: 'Visitors' },
  { key: 'followers', title: 'New followers' },
  { key: 'couponClicks', title: 'Coupon taps' },
  { key: 'claims', title: 'Coupons claimed' },
  { key: 'redemptions', title: 'Coupons redeemed' },
  { key: 'itemClicks', title: 'Item taps' },
  { key: 'orders', title: 'Orders' },
  { key: 'buyers', title: 'Buyers' },
];

/** Insights (S-14, S-15): daily charts over 7, 30 or 90 days, and per-offer totals. */
export function InsightsView({
  range,
  onRangeChange,
  insights,
  offerStats,
  state,
  refreshing,
  onRetry,
}: {
  range: InsightRange;
  onRangeChange: (r: InsightRange) => void;
  insights: ShopInsights | null;
  offerStats: OfferStatsList | null;
  state: 'loading' | 'error' | 'ready';
  /** Refetch keeps the old charts, faded. */
  refreshing: boolean;
  onRetry: () => void;
}) {
  const [table, setTable] = useState(false);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Insights" subtitle={insights ? `${insights.followerCount.toLocaleString('en-IN')} followers · updated every 15 minutes` : undefined} />
      <div className="flex flex-wrap items-center gap-4 px-4 sm:px-0">
        <Segmented<InsightRange>
          label="Date range"
          value={range}
          onChange={onRangeChange}
          options={[
            { value: 7, label: 'Last 7 days' },
            { value: 30, label: 'Last 30 days' },
            { value: 90, label: 'Last 90 days' },
          ]}
        />
        <div className="w-44">
          <Switch label="Show as tables" checked={table} onChange={setTable} />
        </div>
      </div>

      {state === 'loading' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : state === 'error' || !insights ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity sm:gap-6', refreshing && 'opacity-60')}>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {METRICS.map(({ key, title }) => {
              const m = insights.metrics[key];
              return m ? <MetricChart key={key} title={title} metric={m} range={insights.range} showTable={table} /> : <LockedMetric key={key} title={title} />;
            })}
          </div>

          <Card className="flex flex-col gap-3 p-4 sm:p-5">
            <CardHeader title="Offers" />
            {!offerStats || offerStats.offers.length === 0 ? (
              <EmptyState title="No offer activity in this period" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-[15px]">
                  <thead className="text-left text-sm text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-semibold">Offer</th>
                      {['Views', 'Coupon taps', 'Claims', 'Redeemed', 'Orders'].map((h) => (
                        <th key={h} className="px-3 py-2 text-right font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {offerStats.offers.map((o) => (
                      <tr key={o.offerId} className="border-t border-line">
                        <td className="max-w-64 truncate py-2.5 pr-3 font-medium">{o.title}</td>
                        {[o.views, o.couponClicks, o.claims, o.redemptions, o.orders].map((v, i) => (
                          <td key={i} className="px-3 py-2.5 text-right tabular-nums">
                            {v.toLocaleString('en-IN')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
