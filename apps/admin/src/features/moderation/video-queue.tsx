'use client';

import {
  type AdminRole,
  type AdminVideo,
  type AdminVideoDetail,
  adminVideoDetailSchema,
  type AdminVideoPage,
  adminVideoPageSchema,
  type VideoActionInput,
} from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, EmptyState, ErrorState, Sheet, Spinner, Tabs } from '@adsapp/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clapperboard, ExternalLink } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { When } from '@/components/when';
import { adminApi } from '@/lib/api';
import { ago, dateTime } from '@/lib/format';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';
import { REASON_TEXT } from './moderation-view';
import { ReportTabs } from './report-tabs';

type Action = VideoActionInput['action'];

const STATUS: Record<AdminVideo['status'], { label: string; tone: BadgeTone }> = {
  live: { label: 'Live', tone: 'success' },
  hidden: { label: 'Hidden', tone: 'warning' },
  removed: { label: 'Removed', tone: 'danger' },
  unavailable: { label: 'Gone from YouTube', tone: 'neutral' },
};

const ACTION_LABEL: Record<Action, string> = {
  dismiss: 'Dismiss reports',
  hide: 'Hide',
  restore: 'Restore',
  remove: 'Remove',
  block_poster: 'Stop poster posting',
  unblock_poster: 'Allow poster again',
};

function actionsFor(v: AdminVideo): Action[] {
  const out: Action[] = [];
  if (v.openReports > 0) out.push('dismiss');
  if (v.status === 'live') out.push('hide');
  if (v.status === 'hidden') out.push('restore');
  if (v.status !== 'removed') out.push('remove');
  out.push(v.poster.canPostVideos ? 'block_poster' : 'unblock_poster');
  return out;
}

const reasonText = (r: string) => REASON_TEXT[r as keyof typeof REASON_TEXT] ?? r;

/**
 * Video reports (A-11a): reported videos, most reporters first; "All" lists
 * every video. Everyone sees it; managers and above act, each with a reason.
 * `?video=<id>` opens one video.
 */
export function VideoQueue({ role }: { role: AdminRole }) {
  const on = useAdminSession().status === 'authenticated';
  const router = useRouter();
  const pathname = usePathname();
  const open = useSearchParams().get('video');
  const [view, setView] = useState<'open' | 'all'>('open');
  const q = useInfiniteQuery({
    queryKey: ['video-moderation', view],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminVideoPage>('/admin/moderation/videos', { query: { view, ...(pageParam ? { cursor: pageParam } : {}) }, schema: adminVideoPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
  const videos = q.data?.pages.flatMap((p) => p.items) ?? [];
  const setOpen = (id: string | null) => router.replace(id ? `${pathname}?video=${id}` : pathname, { scroll: false });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Reports" subtitle="A report never hides a video by itself. Check, then decide." />
      <ReportTabs />
      <Card className="px-4 pt-1">
        <Tabs label="Videos" className="border-none" value={view} onChange={setView} items={[{ value: 'open', label: 'Reported' }, { value: 'all', label: 'All videos' }]} />
      </Card>
      {q.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : videos.length === 0 ? (
        <Card>
          <EmptyState icon={<Clapperboard className="size-6" />} title={view === 'open' ? 'No reported videos' : 'No videos yet'} />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {videos.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => setOpen(v.id)} className="rounded-card w-full text-left focus-visible:outline-2">
                <Card className="hover:bg-subtle flex gap-3 p-3 sm:p-4">
                  <Thumb v={v} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS[v.status].tone}>{STATUS[v.status].label}</Badge>
                      {v.byShop && <Badge tone="primary">Shop video</Badge>}
                      {v.creator && <Badge tone="accent">Creator</Badge>}
                      {v.reporters >= 3 && (
                        <Badge tone="danger">
                          <AlertTriangle className="size-3" aria-hidden /> {v.reporters} reporters
                        </Badge>
                      )}
                    </div>
                    <p className="line-clamp-2 font-semibold">{v.caption || v.title}</p>
                    <p className="text-muted text-sm">
                      {v.poster.name ?? 'A user'} · {v.channelName} · {v.placeName} · <When>{ago(v.postedAt)}</When>
                    </p>
                    {v.openReports > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(v.reasons).map(([r, n]) => (
                          <Badge key={r} tone="neutral">
                            {reasonText(r)} × {n}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.hasNextPage && (
        <Button variant="outline" className="self-center" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          Load more
        </Button>
      )}
      <Sheet open={open !== null} onClose={() => setOpen(null)} title="Video" size="lg">
        {open && <VideoDetail id={open} canAct={role !== 'support'} />}
      </Sheet>
    </div>
  );
}

function Thumb({ v }: { v: AdminVideo }) {
  return (
    <div className="aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-[8px] bg-black sm:w-20">
      {v.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
        <img src={v.thumbnailUrl} alt="" className="size-full object-cover" />
      )}
    </div>
  );
}

function VideoDetail({ id, canAct }: { id: string; canAct: boolean }) {
  const on = useAdminSession().status === 'authenticated';
  const q = useQuery({ queryKey: ['video-moderation', 'detail', id], enabled: on, queryFn: () => adminApi.get<AdminVideoDetail>(`/admin/moderation/videos/${id}`, { schema: adminVideoDetailSchema }) });
  const act = useAct();
  const [acting, setActing] = useState<Action | null>(null);

  if (q.isPending) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  const v = q.data;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
        <Thumb v={v} />
        <div className="flex min-w-0 flex-col gap-1">
          <Badge tone={STATUS[v.status].tone} className="self-start">
            {STATUS[v.status].label}
          </Badge>
          <p className="font-semibold">{v.title}</p>
          {v.caption && <p className="text-sm">“{v.caption}”</p>}
          <p className="text-muted text-sm">
            {v.channelName}
            {v.creator && ` · creator ${v.creator.name} (${v.creator.channelHandle})`}
            {v.paidPartnership && ' · paid partnership'}
          </p>
          <p className="text-muted text-sm">
            Posted by {v.poster.name ?? 'a user'}
            {!v.poster.canPostVideos && ' (stopped from posting)'} · {v.placeName}
            {v.shop && ` · tagged ${v.shop.name}`}
          </p>
          {v.statusReason && <p className="text-danger text-sm">{v.statusReason}</p>}
          <a href={`https://www.youtube.com/watch?v=${v.youtubeId}`} target="_blank" rel="noopener noreferrer" className="text-primary-ink inline-flex items-center gap-1 text-sm font-semibold hover:underline">
            Watch on YouTube <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      </div>
      {canAct && (
        <div className="flex flex-wrap gap-2">
          {actionsFor(v).map((a) => (
            <Button key={a} size="sm" variant={a === 'remove' || a === 'hide' || a === 'block_poster' ? 'danger-soft' : 'outline'} onClick={() => setActing(a)}>
              {ACTION_LABEL[a]}
            </Button>
          ))}
        </div>
      )}
      <h3 className="font-semibold">Reports ({v.reports.length})</h3>
      {v.reports.length === 0 ? (
        <p className="text-muted text-sm">No reports.</p>
      ) : (
        <ul className="divide-line rounded-card border-line flex flex-col divide-y border">
          {v.reports.map((r) => (
            <li key={r.id} className="p-3 text-sm">
              <p className="font-semibold">
                {reasonText(r.reason)} <span className="text-muted font-normal">· {r.status}</span>
              </p>
              {r.note && <p>“{r.note}”</p>}
              <p className="text-muted">
                {r.reporter.name ?? 'A user'} · {dateTime(r.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <ReasonDialog
        open={acting !== null}
        onClose={() => setActing(null)}
        title={acting ? ACTION_LABEL[acting] : ''}
        body="Logged. The poster and reporters are told; your reason goes to the poster."
        confirmLabel="Confirm"
        tone={acting === 'dismiss' || acting === 'restore' || acting === 'unblock_poster' ? 'primary' : 'danger'}
        onConfirm={async (reason) => {
          if (!acting) return;
          await act(() => adminApi.post<AdminVideoDetail>(`/admin/moderation/videos/${id}/action`, { action: acting, reason }), ['video-moderation', 'overview'], 'Done');
        }}
      />
    </div>
  );
}
