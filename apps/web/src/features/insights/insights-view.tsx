'use client';

import { type InsightRange, type OfferStatsList, type ShopInsights } from '@adsapp/shared';
import { Card, cn, EmptyState, ErrorState, Segmented, Sheet, Skeleton, Switch } from '@adsapp/ui';
import { Lock } from '@/components/solid-icons';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { plural } from '@/lib/format';
import { ChangeChip, LockedTile, MetricChart, MetricTile } from './metric-chart';

type MetricEntry = { key: keyof ShopInsights['metrics']; title: string };

/** What Adsapp brought in: the blue card at the top (owner's design, 21 Dec 2026). */
const RESULTS: MetricEntry[] = [
  { key: 'buyers', title: 'Buyers' },
  { key: 'orders', title: 'Orders' },
  { key: 'redemptions', title: 'Coupons used' },
];

/** How people found the shop: the smaller tiles under it. */
const METRICS: MetricEntry[] = [
  { key: 'visitors', title: 'Visitors' },
  { key: 'followers', title: 'New followers' },
  { key: 'couponClicks', title: 'Coupon taps' },
  { key: 'claims', title: 'Coupons claimed' },
  { key: 'itemClicks', title: 'Item taps' },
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
  const [open, setOpen] = useState<MetricEntry | null>(null);
  const openMetric = open && insights ? insights.metrics[open.key] : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Insights"
        subtitle={insights ? `${plural(insights.followerCount, 'follower')} · updated every 15 minutes` : undefined}
        actions={
          <Segmented<InsightRange>
            label="Date range"
            tone="dark"
            value={range}
            onChange={onRangeChange}
            className="w-full sm:w-auto [&>label]:flex-1"
            options={[
              { value: 7, label: '7 days' },
              { value: 30, label: '30 days' },
              { value: 90, label: '90 days' },
            ]}
          />
        }
      />

      {state === 'loading' ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-52 rounded-[20px]" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {METRICS.map((m) => (
              <Skeleton key={m.key} className="h-24" />
            ))}
          </div>
        </div>
      ) : state === 'error' || !insights ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity sm:gap-6', refreshing && 'opacity-60')}>
          <Results insights={insights} onOpen={setOpen} />
          {/* Stat tiles; a tap opens the daily chart (UX P1-7). */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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

          <OfferRanking stats={offerStats} range={insights.range} />
        </div>
      )}
    </div>
  );
}

/**
 * "In the last 30 days, Adsapp brought you 286 buyers, 335 orders and 215 coupons used at your
 * counter" (owner's design, 21 Dec 2026), with a tile per number. A tile opens its daily chart.
 * On Free these numbers are locked: the card says which packages have them.
 */
function Results({ insights, onOpen }: { insights: ShopInsights; onOpen: (m: MetricEntry) => void }) {
  const shown = RESULTS.map((r) => ({ ...r, metric: insights.metrics[r.key] }));
  const locked = shown.every((r) => !r.metric);
  const canBuy = useCanBuy();
  const words: Record<string, [string, string]> = {
    buyers: ['buyer', 'buyers'],
    orders: ['order', 'orders'],
    redemptions: ['coupon used at your counter', 'coupons used at your counter'],
  };
  const parts = shown
    .filter((r) => r.metric && r.metric.total > 0)
    .map((r) => plural(r.metric!.total, words[r.key]![0], words[r.key]![1]));
  // "a, b and c": the counter words stay on the last part only.
  const sentence =
    parts.length === 0
      ? null
      : parts.length === 1
        ? parts[0]
        : `${parts.slice(0, -1).map((p) => p.replace(' used at your counter', ' used')).join(', ')} and ${parts.at(-1)}`;

  return (
    <section
      aria-labelledby="results-title"
      className="flex flex-col gap-4 rounded-[20px] bg-gradient-to-br from-[#4a6dff] to-[#2349e0] p-4 text-white shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <p className="text-xs font-bold tracking-wide text-white/80 uppercase">
          In the last {insights.range} days, Adsapp brought you
        </p>
        <h2 id="results-title" className="text-xl leading-tight font-extrabold sm:text-[26px]">
          {locked
            ? canBuy
              ? 'See the buyers, orders and coupons Adsapp brings you'
              : 'Buyers, orders and coupons are not in your package'
            : (sentence ?? 'No buyers yet. A new offer or coupon brings people in.')}
        </h2>
      </div>
      {locked ? (
        <PackagesLink className="inline-flex items-center gap-2 self-start rounded-[12px] bg-white px-4 py-2.5 text-sm font-bold text-primary hover:bg-white/90"
        >
          <Lock className="size-4" aria-hidden /> With Basic and Premium packages
        </PackagesLink>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:gap-3">
          {shown.map((r) => (
            <li key={r.key}>
              {r.metric ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onOpen(r)}
                  className="flex h-full w-full flex-col gap-1 rounded-[14px] border border-white/20 bg-white/12 p-3 text-left transition-colors hover:bg-white/20 sm:p-4"
                >
                  <span className="text-xs font-medium text-white/85 sm:text-sm">{r.title}</span>
                  <span className="text-2xl font-extrabold tabular-nums sm:text-[32px] sm:leading-9">
                    {r.metric.total.toLocaleString('en-IN')}
                  </span>
                  <span className="[&>span]:bg-white dark:[&>span]:bg-surface">
                    <ChangeChip pct={r.metric.changePercent} />
                  </span>
                </button>
              ) : (
                <span className="flex h-full flex-col gap-1 rounded-[14px] border border-white/20 bg-white/12 p-3 sm:p-4">
                  <span className="text-xs font-medium text-white/85 sm:text-sm">{r.title}</span>
                  <Lock className="size-5" aria-label="Locked" />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type OfferRow = OfferStatsList['offers'][number];
type SortKey = 'orders' | 'redemptions' | 'views';

/**
 * "Your offers, best first" (owner's design, 21 Dec 2026): offers ranked by orders, redeemed
 * coupons or views in the period, the best one marked "Top offer", a bar for views. Claims and
 * redeemed show "—" for an offer without a coupon.
 */
function OfferRanking({ stats, range }: { stats: OfferStatsList | null; range: number }) {
  const [sort, setSort] = useState<SortKey>('orders');
  const rows = [...(stats?.offers ?? [])].sort((a, b) => b[sort] - a[sort] || b.views - a.views || b.orders - a.orders);
  const maxViews = Math.max(1, ...rows.map((o) => o.views));
  const top = rows[0] && rows[0][sort] > 0 ? rows[0].offerId : null;
  const n = (v: number) => v.toLocaleString('en-IN');
  const coupon = (o: OfferRow, v: number) => (o.hasCoupon ? n(v) : <span className="text-muted">—</span>);

  const tag = (o: OfferRow) =>
    o.offerId === top ? (
      <Tag className="bg-premium text-[#7a5a00] dark:text-amber-300">Top offer</Tag>
    ) : o.deleted ? (
      <Tag className="bg-canvas text-muted">Post deleted</Tag>
    ) : o.hasCoupon ? (
      <Tag className="bg-primary-soft text-primary-ink">Coupon</Tag>
    ) : (
      <Tag className="bg-canvas text-muted">No coupon</Tag>
    );

  const bar = (o: OfferRow) => (
    <span className="flex items-center gap-3">
      <span aria-hidden className="bg-canvas h-2 min-w-16 flex-1 overflow-hidden rounded-full">
        <span className="bg-primary block h-full rounded-full" style={{ width: `${(o.views / maxViews) * 100}%` }} />
      </span>
      <span className="w-12 shrink-0 text-right tabular-nums">{n(o.views)}</span>
    </span>
  );

  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold sm:text-lg">Your offers, best first</h2>
          <p className="text-muted text-sm">Last {range} days</p>
        </div>
        <Segmented<SortKey>
          label="Rank offers by"
          tone="dark"
          size="sm"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'orders', label: 'Orders' },
            { value: 'redemptions', label: 'Redeemed' },
            { value: 'views', label: 'Views' },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No offer activity in this period" />
      ) : (
        <>
          {/* Phones: one block per offer instead of a sideways-scrolling table (UX P1-7). */}
          <ol className="divide-line flex flex-col divide-y sm:hidden">
            {rows.map((o, i) => (
              <li key={o.offerId} className={cn('flex gap-3 py-3', o.offerId === top && 'bg-premium/40 -mx-4 px-4')}>
                <span className="text-muted w-4 shrink-0 pt-0.5 text-sm tabular-nums">{i + 1}</span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="line-clamp-2 font-semibold break-words">{o.title}</p>
                  <span>{tag(o)}</span>
                  <span className="text-muted text-xs">Views</span>
                  <span className="-mt-1 text-sm">{bar(o)}</span>
                  <p className="text-muted text-sm tabular-nums">
                    Claims <span className="text-ink">{coupon(o, o.claims)}</span> · Redeemed <span className="text-ink">{coupon(o, o.redemptions)}</span> · Orders{' '}
                    <span className="text-ink font-bold">{o.orders > 0 ? n(o.orders) : '—'}</span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-muted text-left text-xs font-semibold tracking-wide uppercase">
                <tr className="border-line border-b">
                  <th className="w-8 py-2 pr-2 font-semibold">#</th>
                  <th className="py-2 pr-3 font-semibold">Offer</th>
                  <th className="w-[34%] px-3 py-2 font-semibold">Views</th>
                  <th className="px-3 py-2 text-right font-semibold">Claims</th>
                  <th className="px-3 py-2 text-right font-semibold">Redeemed</th>
                  <th className="py-2 pl-3 text-right font-semibold">Orders</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o, i) => (
                  <tr key={o.offerId} className={cn('border-line border-b last:border-b-0', o.offerId === top && 'bg-premium/40')}>
                    <td className="text-muted py-3 pr-2 pl-1 tabular-nums">{i + 1}</td>
                    <td className="max-w-64 py-3 pr-3">
                      <span className="block truncate font-semibold">{o.title}</span>
                      <span className="mt-1 block">{tag(o)}</span>
                    </td>
                    <td className="px-3 py-3">{bar(o)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{coupon(o, o.claims)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{coupon(o, o.redemptions)}</td>
                    <td className="py-3 pr-1 pl-3 text-right font-bold tabular-nums">{o.orders > 0 ? n(o.orders) : <span className="text-muted font-normal">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}

function Tag({ className, children }: { className: string; children: string }) {
  return <span className={cn('inline-flex rounded-[6px] px-1.5 py-0.5 text-[11px] font-bold', className)}>{children}</span>;
}
