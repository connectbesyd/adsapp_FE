'use client';

import { type EventInsights } from '@adsapp/shared';
import { Card, cn, EmptyState, ErrorState, Skeleton, Switch } from '@adsapp/ui';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { CalendarDays } from '@/components/solid-icons';
import { PageHeader } from '@/components/page-header';
import { When } from '@/components/when';
import { shortDate } from '@/features/insights/chart-date';
import { dateTime } from '@/lib/format';

/** The chart library is big: loaded only when a chart shows (as in the shop's Insights). */
const MetricAreaChart = dynamic(
  () => import('@/features/insights/metric-area-chart').then((m) => m.MetricAreaChart),
  { ssr: false },
);

type Metric = keyof EventInsights['metrics'];
const METRICS: { key: Metric; title: string; about: string }[] = [
  {
    key: 'views',
    title: 'Views',
    about: 'People who opened your event. Each person counts once a day; you are not counted.',
  },
  { key: 'likes', title: 'Likes', about: 'People who like your event.' },
  { key: 'going', title: 'Going', about: 'People who tapped “I’m going”.' },
];

/** The poster's numbers for one event: three totals, and the daily chart of the one picked. */
export function EventInsightsView({
  insights,
  state,
  problem,
  onRetry,
}: {
  insights: EventInsights | null;
  state: 'loading' | 'error' | 'ready';
  problem: 'missing' | 'not-live' | null;
  onRetry: () => void;
}) {
  const [picked, setPicked] = useState<Metric>('views');
  const [table, setTable] = useState(false);
  const metric = METRICS.find((m) => m.key === picked)!;
  const data = insights?.metrics[picked];
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Event insights"
        subtitle={insights?.title}
        back={{ href: '/events/mine', label: 'Back' }}
      />
      {state === 'loading' ? (
        <>
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
        </>
      ) : problem === 'not-live' ? (
        <Card>
          <EmptyState
            icon={<CalendarDays className="size-6" aria-hidden />}
            title="No insights yet"
            body="Pay for the event to make it live. Views, likes and going show here after that."
          />
        </Card>
      ) : state === 'error' || !insights || !data ? (
        <Card>
          <ErrorState
            title={problem ? 'Event not found' : undefined}
            body={problem ? 'It may have been deleted.' : undefined}
            onRetry={problem ? undefined : onRetry}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={m.key === picked}
                onClick={() => setPicked(m.key)}
                className="rounded-card text-left"
              >
                <Card
                  className={cn(
                    'flex h-full flex-col gap-1 p-3 transition-colors sm:p-4',
                    m.key === picked ? 'border-primary bg-primary-soft' : 'hover:bg-subtle',
                  )}
                >
                  <span className="text-muted text-sm">{m.title}</span>
                  <span className="text-2xl font-bold tabular-nums">
                    {insights.metrics[m.key].total.toLocaleString('en-IN')}
                  </span>
                </Card>
              </button>
            ))}
          </div>
          <Card className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold">{metric.title} per day</h2>
              <p className="text-muted text-sm">{metric.about}</p>
            </div>
            {table || data.series.length < 2 ? (
              <div className="border-line max-h-64 overflow-auto rounded-[8px] border">
                <table className="w-full text-sm">
                  <caption className="sr-only">{metric.title} per day</caption>
                  <thead className="bg-subtle sticky top-0 text-left">
                    <tr>
                      <th className="px-3 py-1.5 font-semibold">Day</th>
                      <th className="px-3 py-1.5 text-right font-semibold">{metric.title}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.series].reverse().map((p) => (
                      <tr key={p.date} className="border-line border-t">
                        <td className="px-3 py-1.5">{shortDate(p.date)}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {p.value.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                className="h-56"
                role="img"
                aria-label={`${metric.title}: ${data.total} from ${shortDate(insights.from)} to ${shortDate(insights.to)}`}
              >
                <MetricAreaChart title={metric.title} series={data.series} />
              </div>
            )}
            {data.series.length >= 2 && (
              <Switch checked={table} onChange={setTable} label="Show as a table" />
            )}
          </Card>
          <p className="text-muted text-sm">
            <When>
              {`Event: ${dateTime(insights.startsAt)} · Post ${insights.state === 'ended' ? 'showed' : 'shows'} until ${dateTime(insights.endsAt)}`}
            </When>
          </p>
        </>
      )}
    </div>
  );
}
