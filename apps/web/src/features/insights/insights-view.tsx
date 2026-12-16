'use client';

import { type InsightRange, type OfferStatsList, type ShopInsights } from '@adsapp/shared';
import { Card, CardHeader, cn, EmptyState, ErrorState, Segmented, Sheet, Skeleton, Switch } from '@adsapp/ui';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { plural } from '@/lib/format';
import { LockedTile, MetricChart, MetricTile } from './metric-chart';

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
  const [open, setOpen] = useState<(typeof METRICS)[number] | null>(null);
  const openMetric = open && insights ? insights.metrics[open.key] : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Insights" subtitle={insights ? `${plural(insights.followerCount, 'follower')} · updated every 15 minutes` : undefined} />
      <div>
        <Segmented<InsightRange>
          label="Date range"
          value={range}
          onChange={onRangeChange}
          className="w-full sm:w-auto [&>label]:flex-1"
          options={[
            { value: 7, label: '7 days' },
            { value: 30, label: '30 days' },
            { value: 90, label: '90 days' },
          ]}
        />
      </div>

      {state === 'loading' ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {METRICS.map((m) => (
            <Skeleton key={m.key} className="h-28" />
          ))}
        </div>
      ) : state === 'error' || !insights ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity sm:gap-6', refreshing && 'opacity-60')}>
          {/* Stat tiles; a tap opens the daily chart (UX P1-7). */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {METRICS.map((entry) => {
              const m = insights.metrics[entry.key];
              return m ? <MetricTile key={entry.key} title={entry.title} metric={m} onOpen={() => setOpen(entry)} /> : <LockedTile key={entry.key} title={entry.title} />;
            })}
          </div>
          <Sheet open={!!openMetric} onClose={() => setOpen(null)} title={open?.title ?? ''} description={`Last ${insights.range} days`} size="lg">
            <div className="flex flex-col gap-3 pb-5">
              <Switch label="Show as a table" checked={table} onChange={setTable} />
              {openMetric && open && <MetricChart title={open.title} metric={openMetric} range={insights.range} showTable={table} />}
            </div>
          </Sheet>

          <Card className="flex flex-col gap-3 p-4 sm:p-5">
            <CardHeader title="Offers" />
            {!offerStats || offerStats.offers.length === 0 ? (
              <EmptyState title="No offer activity in this period" />
            ) : (
              <>
              {/* Phones: one row per offer instead of a sideways-scrolling table (UX P1-7). */}
              <ul className="flex flex-col divide-y divide-line sm:hidden">
                {offerStats.offers.map((o) => (
                  <li key={o.offerId} className="flex flex-col gap-0.5 py-2.5">
                    <p className="line-clamp-2 font-medium break-words">
                      {o.title}
                      {o.deleted && <span className="ml-2 text-sm font-normal text-muted">Post deleted</span>}
                    </p>
                    <p className="text-sm text-muted tabular-nums">
                      {plural(o.totalViews, 'view')} in all · this period: {plural(o.views, 'view')} · {plural(o.couponClicks, 'tap')} · {plural(o.claims, 'claim')} · {o.redemptions.toLocaleString('en-IN')} redeemed
                      {o.orders > 0 && ` · ${plural(o.orders, 'order')}`}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[660px] text-sm">
                  <thead className="text-left text-sm text-muted">
                    <tr>
                      <th className="py-2 pr-3 font-semibold">Offer</th>
                      {['Views (all time)', 'Views', 'Coupon taps', 'Claims', 'Redeemed', 'Orders'].map((h) => (
                        <th key={h} className="px-3 py-2 text-right font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {offerStats.offers.map((o) => (
                      <tr key={o.offerId} className="border-t border-line">
                        <td className="max-w-64 py-2.5 pr-3 font-medium">
                          <span className="block truncate">{o.title}</span>
                          {o.deleted && <span className="block text-sm font-normal text-muted">Post deleted · numbers kept</span>}
                        </td>
                        {[o.totalViews, o.views, o.couponClicks, o.claims, o.redemptions, o.orders].map((v, i) => (
                          <td key={i} className="px-3 py-2.5 text-right tabular-nums">
                            {v.toLocaleString('en-IN')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
