'use client';

import { type InsightMetric } from '@adsapp/shared';
import { Card, cn } from '@adsapp/ui';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Lock } from '@/components/solid-icons';
import Link from 'next/link';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const SERIES = '#3862FD';
const GRID = 'var(--color-line)';
const MUTED = 'var(--color-muted)';

const shortDate = (d: string) => new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

/** "+12.5% vs previous 30 days" — direction carried by icon and words, not color alone. */
function Change({ pct, range }: { pct: number | null; range: number }) {
  if (pct == null) return null;
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm', pct > 0 ? 'text-success' : pct < 0 ? 'text-danger' : 'text-muted')}>
      <Icon className="size-4" aria-hidden />
      {pct > 0 ? 'Up' : pct < 0 ? 'Down' : 'No change,'} {pct !== 0 && `${Math.abs(pct)}%`} vs previous {range} days
    </span>
  );
}

/**
 * Compact change for stat tiles: "↑ 12%". `plain` drops the pill (small tiles, 21 Dec 2026 design).
 * With no previous period to compare with: a dash ("—"), or nothing when `hideEmpty`.
 */
export function ChangeChip({ pct, plain, hideEmpty }: { pct: number | null; plain?: boolean; hideEmpty?: boolean }) {
  if (pct == null) {
    if (hideEmpty) return null;
    return (
      <span className={cn('inline-flex items-center text-xs font-semibold text-muted', !plain && 'rounded-full bg-canvas px-2 py-0.5')}>
        —<span className="sr-only">No earlier period to compare with</span>
      </span>
    );
  }
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums',
        pct > 0 ? 'text-success' : pct < 0 ? 'text-danger' : 'text-muted',
        !plain && ['rounded-full px-2 py-0.5', pct > 0 ? 'bg-success-soft' : pct < 0 ? 'bg-danger-soft' : 'bg-canvas'],
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">{pct > 0 ? 'Up' : pct < 0 ? 'Down' : 'No change'}</span>
      {pct !== 0 && `${Math.abs(pct)}%`}
    </span>
  );
}

/** One metric as a tile (UX P1-7): label, total, change. Tapping opens the daily chart. */
export function MetricTile({ title, metric, onOpen }: { title: string; metric: InsightMetric; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="text-left" aria-haspopup="dialog">
      <Card className="flex h-full flex-col gap-1.5 p-4 transition-colors hover:bg-subtle">
        <span className="text-sm text-muted">{title}</span>
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-bold tabular-nums">{metric.total.toLocaleString('en-IN')}</span>
          <ChangeChip pct={metric.changePercent} plain />
        </span>
      </Card>
    </button>
  );
}

/** A locked metric as a tile (Free plan). */
export function LockedTile({ title }: { title: string }) {
  return (
    <Link href="/shop/billing" className="block">
      <Card className="flex h-full flex-col gap-1 p-4 transition-colors hover:bg-subtle">
        <span className="text-sm text-muted">{title}</span>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-ink">
          <Lock className="size-4" aria-hidden /> Basic and Premium
        </span>
      </Card>
    </Link>
  );
}

/**
 * One metric (S-14): hero total, change, and a single-series daily chart
 * with a crosshair tooltip. Single series → the title names it, no legend.
 */
export function MetricChart({ title, metric, range, showTable }: { title: string; metric: InsightMetric; range: number; showTable: boolean }) {
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-muted">{title}</h3>
        <p className="text-[28px] leading-tight font-semibold">{metric.total.toLocaleString('en-IN')}</p>
        <Change pct={metric.changePercent} range={range} />
      </div>
      {showTable ? (
        <div className="max-h-56 overflow-auto rounded-[8px] border border-line">
          <table className="w-full text-sm">
            <caption className="sr-only">{title} per day</caption>
            <thead className="sticky top-0 bg-subtle text-left">
              <tr>
                <th className="px-3 py-1.5 font-semibold">Day</th>
                <th className="px-3 py-1.5 text-right font-semibold">{title}</th>
              </tr>
            </thead>
            <tbody>
              {[...metric.series].reverse().map((p) => (
                <tr key={p.date} className="border-t border-line">
                  <td className="px-3 py-1.5">{shortDate(p.date)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{p.value.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-40" role="img" aria-label={`${title}: ${metric.total} in the last ${range} days`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={metric.series} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`fill-${title.replace(/\W/g, "")}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={SERIES} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={28} />
              <YAxis allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} width={36} />
              <Tooltip
                cursor={{ stroke: MUTED, strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as { date: string; value: number } | undefined;
                  if (!active || !p) return null;
                  return (
                    <div className="rounded-[8px] border border-line bg-surface px-3 py-2 shadow-pop">
                      <p className="text-base font-semibold tabular-nums">{p.value.toLocaleString('en-IN')}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <span className="inline-block h-0.5 w-3 rounded-full" style={{ background: SERIES }} aria-hidden />
                        {title} · {shortDate(p.date)}
                      </p>
                    </div>
                  );
                }}
              />
              <Area type="monotone" dataKey="value" stroke={SERIES} strokeWidth={2} fill={`url(#fill-${title.replace(/\W/g, "")})`} activeDot={{ r: 4, stroke: 'var(--color-surface)', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

/** Free plan: this chart needs a paid plan (S-14). */
export function LockedMetric({ title }: { title: string }) {
  return (
    <Card className="flex min-h-56 flex-col items-center justify-center gap-2 p-5 text-center">
      <Lock className="size-6 text-muted" aria-hidden />
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted">Available on Basic and Premium.</p>
      <Link href="/shop/billing" className="text-sm font-semibold text-primary-ink hover:underline">
        Upgrade
      </Link>
    </Card>
  );
}
