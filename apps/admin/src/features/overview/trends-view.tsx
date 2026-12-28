'use client';

import { type AdminTrends, type InsightMetric, type InsightRange } from '@adsapp/shared';
import { Card, cn, ErrorState, Segmented, shortDate, Skeleton, Switch } from '@adsapp/ui';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import dynamic from 'next/dynamic';
import { type ReactNode, useState } from 'react';
import { rupees } from '@/lib/format';
import { SERIES_1, SERIES_2 } from './trend-format';

/** The chart library is ~100 KB: loaded after the tiles are on screen. */
const DailyBars = dynamic(() => import('./trend-charts').then((m) => m.DailyBars), { ssr: false });
const CouponLines = dynamic(() => import('./trend-charts').then((m) => m.CouponLines), { ssr: false });

const RANGES = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
] as const satisfies readonly { value: InsightRange; label: string }[];

const GRID = 'grid grid-cols-1 gap-3';

const count = (n: number) => n.toLocaleString('en-IN');

/** "↑ Up 12.5% vs the 30 days before": the icon and the word say the direction, not only the colour. */
function Change({ metric, range }: { metric: InsightMetric; range: number }) {
  const pct = metric.changePercent;
  if (pct === null) {
    return <span className="text-xs font-semibold text-muted">{metric.total > 0 ? `None in the ${range} days before` : `Same as the ${range} days before`}</span>;
  }
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1 rounded-full py-0.5 pr-2.5 pl-1.5 text-xs font-semibold',
        pct > 0 ? 'bg-success-soft text-success' : pct < 0 ? 'bg-danger-soft text-danger' : 'bg-canvas text-muted',
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {pct === 0 ? 'Same as' : `${pct > 0 ? 'Up' : 'Down'} ${count(Math.abs(pct))}% vs`} the {range} days before
    </span>
  );
}

function ChartCard({ title, sub, head, label, empty, children }: { title: string; sub?: string; head: ReactNode; label: string; empty: string | null; children: ReactNode }) {
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-[15px] font-bold">
          {title}
          {sub && <span className="font-normal text-muted"> · {sub}</span>}
        </h3>
        {head}
      </div>
      {empty ? (
        <p className="mt-auto flex h-52 items-center justify-center text-sm text-muted">{empty}</p>
      ) : (
        // At the bottom, so the charts of one row line up whatever their headings need.
        <div className="mt-auto h-52" role="group" aria-label={label}>
          {children}
        </div>
      )}
    </Card>
  );
}

/** One metric: total, change, and its daily columns. */
function MetricCard({ title, sub, metric, trends, money }: { title: string; sub?: string; metric: InsightMetric; trends: AdminTrends; money?: boolean }) {
  const total = money ? rupees(metric.total) : count(metric.total);
  return (
    <ChartCard
      title={title}
      sub={sub}
      label={`${title} per day, ${total} in the last ${trends.range} days`}
      // Refunds can bring a day, or the total, down to 0: only a period with no day at all is empty.
      empty={metric.series.some((p) => p.value !== 0) ? null : `Nothing in the last ${trends.range} days`}
      head={
        <>
          <p className="text-[26px] leading-tight font-extrabold tabular-nums">{total}</p>
          <Change metric={metric} range={trends.range} />
        </>
      }
    >
      <DailyBars title={title} series={metric.series} today={trends.to} money={money} />
    </ChartCard>
  );
}

/** Claimed and redeemed together; their totals are the legend. */
function CouponsCard({ trends }: { trends: AdminTrends }) {
  const { couponsClaimed: claimed, couponsRedeemed: redeemed } = trends.metrics;
  const parts = [
    { name: 'Claimed', metric: claimed, color: SERIES_1 },
    { name: 'Redeemed', metric: redeemed, color: SERIES_2 },
  ];
  return (
    <ChartCard
      title="Coupons"
      label={`Coupons per day, ${count(claimed.total)} claimed and ${count(redeemed.total)} redeemed in the last ${trends.range} days`}
      empty={claimed.total + redeemed.total > 0 ? null : `Nothing in the last ${trends.range} days`}
      head={
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          {parts.map((p) => (
            <div key={p.name} className="flex flex-col gap-0.5">
              <p className="flex items-baseline gap-2">
                <span className="text-[26px] leading-tight font-extrabold tabular-nums">{count(p.metric.total)}</span>
                <span className="inline-flex items-center gap-1.5 text-sm">
                  <span className="inline-block h-0.5 w-4 rounded-full" style={{ background: p.color }} aria-hidden />
                  {p.name}
                </span>
              </p>
              <Change metric={p.metric} range={trends.range} />
            </div>
          ))}
        </div>
      }
    >
      <CouponLines claimed={claimed.series} redeemed={redeemed.series} today={trends.to} />
    </ChartCard>
  );
}

/** Every number of the graphs, newest day first. */
function TrendsTable({ trends }: { trends: AdminTrends }) {
  const m = trends.metrics;
  const columns: { title: string; metric: InsightMetric; format: (n: number) => string }[] = [
    // Not sent to support.
    ...(m.revenue ? [{ title: 'Revenue', metric: m.revenue, format: rupees }] : []),
    { title: 'New shops', metric: m.newShops, format: count },
    // Drawn in the blue card.
    ...(m.newUsers ? [{ title: 'New users', metric: m.newUsers, format: count }] : []),
    ...(m.newStaff ? [{ title: 'New staff logins', metric: m.newStaff, format: count }] : []),
    { title: 'Orders', metric: m.orders, format: count },
    { title: 'Coupons claimed', metric: m.couponsClaimed, format: count },
    { title: 'Coupons redeemed', metric: m.couponsRedeemed, format: count },
  ];
  const days = m.newShops.series.map((p, i) => ({ date: p.date, i })).reverse();
  return (
    <Card className="max-h-[480px] overflow-auto">
      <table className="w-full text-sm whitespace-nowrap">
        <caption className="sr-only">Daily numbers, last {trends.range} days</caption>
        <thead className="sticky top-0 bg-subtle text-left text-xs tracking-wide text-muted uppercase">
          <tr>
            <th scope="col" className="px-5 py-3 font-bold">Day</th>
            {columns.map((c) => (
              <th key={c.title} scope="col" className="px-5 py-3 text-right font-bold">{c.title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map(({ date, i }) => (
            <tr key={date} className="border-t border-line">
              <th scope="row" className="px-5 py-2.5 text-left font-medium">{date === trends.to ? 'Today so far' : shortDate(date)}</th>
              {columns.map((c) => (
                <td key={c.title} className="px-5 py-2.5 text-right tabular-nums">{c.format(c.metric.series[i]?.value ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** The overview graphs (A-03): daily revenue, new shops, orders and coupons over 7, 30 or 90 days. */
export function TrendsView({
  range,
  onRangeChange,
  trends,
  state,
  refreshing,
  onRetry,
}: {
  range: InsightRange;
  onRangeChange: (r: InsightRange) => void;
  trends: AdminTrends | null;
  state: 'loading' | 'error' | 'ready';
  /** Another range is loading: the old graphs stay, faded. */
  refreshing: boolean;
  onRetry: () => void;
}) {
  const [table, setTable] = useState(false);
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="flex-1 text-[17px] font-extrabold">Trends</h2>
        <Switch label="Show as table" checked={table} onChange={setTable} />
        <Segmented<InsightRange> label="Date range" tone="dark" value={range} onChange={onRangeChange} options={RANGES} />
      </div>
      {state === 'loading' ? (
        <div className={cn(GRID, 'lg:grid-cols-2 min-[112.5rem]:grid-cols-4')}>
          {['revenue', 'shops', 'orders', 'coupons'].map((k) => (
            <Skeleton key={k} className="h-80" />
          ))}
        </div>
      ) : state === 'error' || !trends ? (
        <Card>
          <ErrorState title="The graphs didn’t load" onRetry={onRetry} />
        </Card>
      ) : (
        <div className={cn('transition-opacity', refreshing && 'opacity-60')} aria-busy={refreshing}>
          {table ? (
            <TrendsTable trends={trends} />
          ) : (
            <div className={cn(GRID, trends.metrics.revenue ? 'lg:grid-cols-2 min-[112.5rem]:grid-cols-4' : 'lg:grid-cols-2 lg:max-[112.5rem]:[&>*:last-child]:col-span-2 min-[112.5rem]:grid-cols-3')}>
              {trends.metrics.revenue && <MetricCard title="Revenue" sub="incl. GST, after refunds" metric={trends.metrics.revenue} trends={trends} money />}
              <MetricCard title="New shops" metric={trends.metrics.newShops} trends={trends} />
              <MetricCard title="Orders" metric={trends.metrics.orders} trends={trends} />
              <CouponsCard trends={trends} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
