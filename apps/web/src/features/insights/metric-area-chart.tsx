'use client';

import { type InsightMetric } from '@adsapp/shared';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { shortDate } from './chart-date';

const SERIES = '#3862FD';
const GRID = 'var(--color-line)';
const MUTED = 'var(--color-muted)';

/** The daily line of one metric (metric-chart.tsx loads this file only when it is shown). */
export function MetricAreaChart({
  title,
  series,
}: {
  title: string;
  series: InsightMetric['series'];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={series} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`fill-${title.replace(/\W/g, '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SERIES} stopOpacity={0.18} />
            <stop offset="100%" stopColor={SERIES} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="date"
          tickFormatter={shortDate}
          tick={{ fill: MUTED, fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          minTickGap={28}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: MUTED, fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={36}
        />
        <Tooltip
          cursor={{ stroke: MUTED, strokeWidth: 1 }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as { date: string; value: number } | undefined;
            if (!active || !p) return null;
            return (
              <div className="border-line bg-surface shadow-pop rounded-[8px] border px-3 py-2">
                <p className="text-base font-semibold tabular-nums">
                  {p.value.toLocaleString('en-IN')}
                </p>
                <p className="text-muted flex items-center gap-1.5 text-xs">
                  <span
                    className="inline-block h-0.5 w-3 rounded-full"
                    style={{ background: SERIES }}
                    aria-hidden
                  />
                  {title} · {shortDate(p.date)}
                </p>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke={SERIES}
          strokeWidth={2}
          fill={`url(#fill-${title.replace(/\W/g, '')})`}
          activeDot={{ r: 4, stroke: 'var(--color-surface)', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
