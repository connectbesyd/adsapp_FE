'use client';

import {
  type AdminRole,
  type EventModerationAction,
  type EventModerationGroup,
  type EventModerationQueue,
  type EventModerationResult,
  eventModerationQueueSchema,
} from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, Checkbox, EmptyState, ErrorState, Img, Spinner, Tabs } from '@adsapp/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarDays } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { When } from '@/components/when';
import { adminApi } from '@/lib/api';
import { ago, dateTime, plural } from '@/lib/format';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';
import { REASON_TEXT } from './moderation-view';
import { ReportTabs } from './report-tabs';

const STATE: Record<EventModerationGroup['event']['state'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft (unpaid)', tone: 'neutral' },
  live: { label: 'Live', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  ended: { label: 'Ended', tone: 'neutral' },
  removed: { label: 'Removed', tone: 'danger' },
};

const ACTIONS: { action: EventModerationAction; label: string; supportRequest?: string; tone: 'primary' | 'danger' }[] = [
  { action: 'dismiss', label: 'Dismiss reports', tone: 'primary' },
  { action: 'pause', label: 'Pause event', supportRequest: 'Request pause', tone: 'danger' },
  { action: 'restore', label: 'Restore', tone: 'primary' },
  { action: 'remove', label: 'Remove event', supportRequest: 'Request removal', tone: 'danger' },
];

function allowed(a: EventModerationAction, state: EventModerationGroup['event']['state'], role: AdminRole) {
  if (role === 'support' && (a === 'dismiss' || a === 'restore')) return false;
  if (a === 'restore') return state === 'paused';
  if (a === 'pause') return state === 'live';
  if (a === 'remove') return state !== 'removed';
  return true;
}

/**
 * Event reports (A-11b): most reported first. Reports never take an event
 * down; a manager decides. No refunds. Support can only ask for a pause or
 * removal (an approval for the super admin).
 */
export function EventQueue({ role }: { role: AdminRole }) {
  const on = useAdminSession().status === 'authenticated';
  const focus = useSearchParams().get('event');
  const [view, setView] = useState<'open' | 'handled'>('open');
  const q = useInfiniteQuery({
    queryKey: ['event-moderation', view],
    enabled: on,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => adminApi.get<EventModerationQueue>('/admin/moderation/events', { query: { view, page: pageParam }, schema: eventModerationQueueSchema }),
    getNextPageParam: (l) => l.nextPage ?? undefined,
  });
  const act = useAct();
  const [acting, setActing] = useState<{ group: EventModerationGroup; action: EventModerationAction } | null>(null);
  const [block, setBlock] = useState(false);

  const groups = (q.data?.pages.flatMap((p) => p.events) ?? []).sort((a, b) => (a.event.id === focus ? -1 : b.event.id === focus ? 1 : 0));
  const label = (a: (typeof ACTIONS)[number]) => (role === 'support' && a.supportRequest) || a.label;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Reports" subtitle="A report never takes an event down by itself. Check, then decide. Paid events are never refunded." />
      <ReportTabs />
      <Card className="px-4 pt-1">
        <Tabs label="Event reports" className="border-none" value={view} onChange={setView} items={[{ value: 'open', label: 'Open' }, { value: 'handled', label: 'Handled' }]} />
      </Card>
      {q.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState icon={<CalendarDays className="size-6" />} title={view === 'open' ? 'No open event reports' : 'Nothing handled recently'} />
        </Card>
      ) : (
        groups.map((g) => (
          <Card key={g.event.id} className={`flex flex-col gap-4 p-5 ${g.event.id === focus ? 'ring-primary ring-2' : ''}`}>
            <div className="flex flex-col gap-4 sm:flex-row">
              {g.event.images[0] && <Img src={g.event.images[0].sizes.sm} alt="" className="aspect-[4/5] w-24 shrink-0 rounded-[8px] object-cover" />}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-semibold">{g.event.title}</p>
                  <Badge tone={STATE[g.event.state].tone}>{STATE[g.event.state].label}</Badge>
                  {g.reporters >= 3 && (
                    <Badge tone="danger">
                      <AlertTriangle className="size-3" aria-hidden /> {g.reporters} people reported
                    </Badge>
                  )}
                </div>
                <p className="text-muted text-sm">
                  {g.event.placeName} · {dateTime(g.event.startsAt)} · post shows until {dateTime(g.event.endsAt)} · {plural(g.event.likeCount, 'like')}
                </p>
                <p className="text-muted text-sm">
                  Posted by {g.event.poster.name ?? 'a user'}
                  {!g.event.poster.canPostEvents && ' (stopped from posting events)'} · {g.openReports} open · last <When>{ago(g.lastReportAt)}</When>
                </p>
                {g.event.statusReason && <p className="text-danger text-sm">{g.event.statusReason}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {g.reasons.map((r) => (
                    <Badge key={r.reason} tone="neutral">
                      {REASON_TEXT[r.reason]} × {r.count}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
                {ACTIONS.filter((a) => allowed(a.action, g.event.state, role)).map((a) => (
                  <Button key={a.action} size="sm" variant={a.tone === 'danger' ? 'danger-soft' : 'outline'} onClick={() => setActing({ group: g, action: a.action })}>
                    {label(a)}
                  </Button>
                ))}
              </div>
            </div>
            <ul className="divide-line rounded-card border-line flex flex-col divide-y border">
              {g.reports.map((r) => (
                <li key={r.id} className="flex gap-3 p-3 text-sm">
                  {r.photo && (
                    <a href={r.photo.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      <Img src={r.photo.url} alt="Photo with the report" className="size-16 rounded-[8px] object-cover" />
                    </a>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{REASON_TEXT[r.reason]}</p>
                    {r.note && <p>“{r.note}”</p>}
                    <p className="text-muted">
                      {r.reporter.name ?? 'A user'}
                      {!r.reporter.canReport && ' (lost report option)'} · {dateTime(r.createdAt)}
                    </p>
                    {r.resolutionNote && <p className="text-muted">Outcome: {r.resolutionNote}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))
      )}
      {!q.isPending && !q.isError && <LoadMore hasMore={q.hasNextPage} loading={q.isFetchingNextPage} onLoadMore={() => void q.fetchNextPage()} />}
      <ReasonDialog
        open={acting !== null}
        onClose={() => {
          setActing(null);
          setBlock(false);
        }}
        title={acting ? `${label(ACTIONS.find((a) => a.action === acting.action)!)}: ${acting.group.event.title}` : ''}
        body={acting?.action === 'dismiss' ? 'Nothing changes for the event. Reporters are told.' : 'The poster and reporters are told. Your note goes to the poster. No refund.'}
        confirmLabel={role === 'support' ? 'Send request' : 'Confirm'}
        tone={acting && (acting.action === 'pause' || acting.action === 'remove') ? 'danger' : 'primary'}
        onConfirm={async (note) => {
          if (!acting) return;
          await act(
            () => adminApi.post<EventModerationResult>(`/admin/moderation/events/${acting.group.event.id}/resolve`, { action: acting.action, note, blockPoster: block }),
            ['event-moderation', 'overview', 'approvals'],
            'Done — the poster and reporters are told',
          );
        }}
      >
        {acting && (acting.action === 'pause' || acting.action === 'remove') && role !== 'support' && (
          <Checkbox label="Also stop this person posting events" checked={block} onChange={(e) => setBlock(e.target.checked)} />
        )}
      </ReasonDialog>
    </div>
  );
}
