'use client';

import { type InsightMetric } from '@adsapp/shared';
import { dateLabel, shortDate } from '@adsapp/ui';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { rupees } from '@/lib/format';
import { axisFormat, SERIES_1, SERIES_2 } from './trend-format';

const GRID = 'var(--color-line)';
const MUTED = 'var(--color-muted)';
const MARGIN = { top: 6, right: 8, bottom: 0, left: 0 };

const xAxis = {
  dataKey: 'date',
  tickFormatter: shortDate,
  tick: { fill: MUTED, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: GRID },
  minTickGap: 28,
} as const;

const yAxis = {
  tick: { fill: MUTED, fontSize: 12 },
  tickLine: false,
  axisLine: false,
  width: 'auto',
} as const;

/** The values of one day; today's bar or point is still growing, so the box says so. */
function DayBox({ date, today, rows }: { date: string; today: string; rows: { value: string; label: string; color: string }[] }) {
  return (
    <div className="rounded-[8px] border border-line bg-surface px-3 py-2 shadow-pop">
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-3 rounded-full" style={{ background: r.color }} aria-hidden />
          <span className="font-semibold tabular-nums">{r.value}</span>
          <span className="text-xs text-muted">{r.label}</span>
        </p>
      ))}
      <p className="text-xs text-muted">{date === today ? 'Today so far' : dateLabel(date)}</p>
    </div>
  );
}

/** One metric per day as columns. Money comes in paise and is drawn in rupees, so the axis has round numbers. */
export function DailyBars({ title, series, today, money }: { title: string; series: InsightMetric['series']; today: string; money?: boolean }) {
  const data = series.map((p) => ({ date: p.date, value: money ? p.value / 100 : p.value }));
  const format = axisFormat(Math.max(...data.map((p) => p.value)));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={MARGIN}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis {...xAxis} />
        <YAxis {...yAxis} allowDecimals={money} tickFormatter={(v: number) => `${money ? '₹' : ''}${format(v)}`} />
        <Tooltip
          cursor={{ fill: 'var(--color-subtle)', stroke: 'none' }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as { date: string; value: number } | undefined;
            if (!active || !p) return null;
            const value = money ? rupees(Math.round(p.value * 100)) : p.value.toLocaleString('en-IN');
            return <DayBox date={p.date} today={today} rows={[{ value, label: title, color: SERIES_1 }]} />;
          }}
        />
        <Bar dataKey="value" fill={SERIES_1} radius={series.length > 31 ? [2, 2, 0, 0] : [4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Coupons claimed and redeemed per day, on one axis. */
export function CouponLines({ claimed, redeemed, today }: { claimed: InsightMetric['series']; redeemed: InsightMetric['series']; today: string }) {
  const data = claimed.map((p, i) => ({ date: p.date, claimed: p.value, redeemed: redeemed[i]?.value ?? 0 }));
  const format = axisFormat(Math.max(...data.map((p) => Math.max(p.claimed, p.redeemed))));
  const line = { type: 'linear', strokeWidth: 2, dot: false, activeDot: { r: 4, stroke: 'var(--color-surface)', strokeWidth: 2 }, isAnimationActive: false } as const;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={MARGIN}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis {...xAxis} />
        <YAxis {...yAxis} allowDecimals={false} tickFormatter={format} />
        <Tooltip
          cursor={{ stroke: MUTED, strokeWidth: 1 }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !p) return null;
            return (
              <DayBox
                date={p.date}
                today={today}
                rows={[
                  { value: p.claimed.toLocaleString('en-IN'), label: 'Claimed', color: SERIES_1 },
                  { value: p.redeemed.toLocaleString('en-IN'), label: 'Redeemed', color: SERIES_2 },
                ]}
              />
            );
          }}
        />
        <Line {...line} dataKey="claimed" stroke={SERIES_1} />
        <Line {...line} dataKey="redeemed" stroke={SERIES_2} />
      </LineChart>
    </ResponsiveContainer>
  );
}
