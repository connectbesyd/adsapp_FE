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
import { Badge, type BadgeTone, Button, Card, EmptyState, ErrorState, Sheet, Skeleton } from '@adsapp/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { RowsSkeleton } from '@/components/data-table';
import { TabsBar } from '@/components/filters';
import { Clapperboard } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge } from '@/components/status';
import { When } from '@/components/when';
import { adminApi } from '@/lib/api';
import { ago } from '@/lib/format';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';
import { ManyReporters, ReasonChips, ReportFold } from './report-parts';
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
      <PageHeader
        title="Reports"
        subtitle="A report never hides a video by itself. Check, then decide."
        below={
          <>
            <ReportTabs />
            <TabsBar label="Videos" value={view} onChange={setView} items={[{ value: 'open', label: 'Reported' }, { value: 'all', label: 'All videos' }]} />
          </>
        }
      />
      {q.isPending ? (
        <RowsSkeleton />
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : videos.length === 0 ? (
        <Card>
          <EmptyState icon={<Clapperboard className="size-6" />} title={view === 'open' ? 'No reported videos' : 'No videos yet'} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-line flex flex-col divide-y">
            {videos.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => setOpen(v.id)} className="hover:bg-subtle flex w-full items-center gap-3 p-4 text-left transition-colors focus-visible:-outline-offset-2 sm:gap-4 sm:px-5">
                  <Thumb v={v} />
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={STATUS[v.status].tone}>{STATUS[v.status].label}</StatusBadge>
                      {v.byShop && <Badge tone="primary">Shop video</Badge>}
                      {v.creator && <Badge tone="accent">Creator</Badge>}
                      <ManyReporters count={v.reporters} />
                    </span>
                    <span className="line-clamp-2 text-[15px] font-bold break-words">{v.caption || v.title}</span>
                    <span className="text-muted text-sm">
                      {v.poster.name ?? 'A user'} · {v.channelName} · {v.placeName} · <When>{ago(v.postedAt)}</When>
                    </span>
                    {v.openReports > 0 && <ReasonChips reasons={Object.entries(v.reasons).map(([reason, count]) => ({ reason, count }))} />}
                  </span>
                  <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <LoadMore hasMore={q.hasNextPage} loading={q.isFetchingNextPage} onLoadMore={() => void q.fetchNextPage()} />
      <Sheet open={open !== null} onClose={() => setOpen(null)} title="Video" size="lg">
        {open && <VideoDetail id={open} canAct={role !== 'support'} />}
      </Sheet>
    </div>
  );
}

function Thumb({ v }: { v: AdminVideo }) {
  return (
    <div className="aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-[12px] bg-black sm:w-20">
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

  if (q.isPending) return <Skeleton className="h-64" />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  const v = q.data;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
        <Thumb v={v} />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <StatusBadge tone={STATUS[v.status].tone}>{STATUS[v.status].label}</StatusBadge>
          <p className="text-[17px] leading-6 font-bold break-words">{v.title}</p>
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
      {v.reports.length === 0 ? (
        <p className="text-muted text-sm">No reports.</p>
      ) : (
        <ReportFold before={<h3 className="mr-auto text-[17px] font-extrabold">Reports</h3>} reports={v.reports.map((r) => ({ ...r, about: r.status }))} defaultOpen />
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
