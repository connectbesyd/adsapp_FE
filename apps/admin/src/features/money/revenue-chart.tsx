'use client';

import { type RevenueReport } from '@adsapp/shared';
import { shortDate } from '@adsapp/ui';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { rupees } from '@/lib/format';

/** Net revenue per day, plan… (money-views.tsx loads this file only when it is shown). */
export function RevenueChart({ rows, groupBy }: { rows: RevenueReport['rows']; groupBy: string }) {
  const label = (l: string) => (groupBy === 'day' ? shortDate(l) : l);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis
          dataKey="label"
          tickFormatter={(l: string) => label(l)}
          tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: 'var(--color-line)' }}
        />
        <YAxis
          tickFormatter={(v: number) => `₹${Math.round(v / 100).toLocaleString('en-IN')}`}
          tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={72}
        />
        <Tooltip
          cursor={{ fill: 'var(--color-subtle)' }}
          content={({ active, payload }) => {
            const r = payload?.[0]?.payload as RevenueReport['rows'][number] | undefined;
            if (!active || !r) return null;
            return (
              <div className="border-line bg-surface shadow-pop rounded-[8px] border px-3 py-2">
                <p className="font-semibold tabular-nums">{rupees(r.net)}</p>
                <p className="text-muted text-xs">
                  {label(r.label)} · {r.payments} {r.payments === 1 ? 'payment' : 'payments'}
                </p>
              </div>
            );
          }}
        />
        <Bar
          dataKey="net"
          fill="var(--color-primary)"
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
