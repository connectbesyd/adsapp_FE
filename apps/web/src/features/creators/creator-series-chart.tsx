'use client';

import { type CreatorDashboard } from '@adsapp/shared';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { shortDate } from '@/features/insights/chart-date';
import { SERIES, SHOPS_SERIES } from './series-colors';

const GRID = 'var(--color-line)';
const MUTED = 'var(--color-muted)';
const TOOLTIP_STYLE = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-line)',
  borderRadius: 8,
  color: 'var(--color-ink)',
};

/** Users and shops who joined with the creator's code, per day. */
export function CreatorSeriesChart({ series }: { series: CreatorDashboard['series'] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={series} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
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
          width={32}
        />
        <Tooltip
          cursor={{ fill: 'var(--color-subtle)' }}
          contentStyle={TOOLTIP_STYLE}
          labelFormatter={(d) => shortDate(String(d))}
          formatter={(v, name) => [String(v), name === 'shops' ? 'Shops' : 'Users']}
        />
        <Bar dataKey="count" stackId="joined" fill={SERIES} isAnimationActive={false} />
        <Bar
          dataKey="shops"
          stackId="joined"
          fill={SHOPS_SERIES}
          radius={[3, 3, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
