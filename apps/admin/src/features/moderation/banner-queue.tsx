'use client';

import { type AdminBanner, type AdminBannerPage, adminBannerPageSchema, type AdminRole, BANNER_ACTIONS, type BannerAction, type BannerStatus } from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, EmptyState, ErrorState, Img } from '@adsapp/ui';
import { errorMessage } from '@adsapp/api';
import { useInfiniteQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { TabsBar } from '@/components/filters';
import { GalleryHorizontal } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ContentLoading } from '@/components/page-state';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { When } from '@/components/when';
import { adminApi } from '@/lib/api';
import { ago, date, dateTime } from '@/lib/format';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';

const TABS: { value: BannerStatus; label: string }[] = [
  // Banners go live without review (18 Dec 2026): live first; Waiting and Rejected hold older rows only.
  { value: 'active', label: 'Live' },
  { value: 'paused', label: 'Paused' },
  { value: 'removed', label: 'Removed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'pending_review', label: 'Waiting' },
];

const STATE: Record<AdminBanner['state'], { label: string; tone: BadgeTone }> = {
  pending_review: { label: 'Waiting for review', tone: 'warning' },
  active: { label: 'Showing', tone: 'success' },
  scheduled: { label: 'Starts later', tone: 'primary' },
  paused: { label: 'Paused', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
  removed: { label: 'Removed', tone: 'neutral' },
  ended: { label: 'Ended', tone: 'neutral' },
};

const LABEL: Record<BannerAction, string> = { approve: 'Approve', reject: 'Reject', pause: 'Pause', restore: 'Restore', remove: 'Remove' };
const DONE: Record<BannerAction, string> = { approve: 'Approved', reject: 'Rejected', pause: 'Paused', restore: 'Restored', remove: 'Removed' };
const needsReason = (a: BannerAction) => a !== 'approve' && a !== 'restore';

/**
 * Area banner moderation (A-11c): banners go live without review (decided
 * 18 Dec 2026), so this lists live banners first, newest first. Managers and
 * above pause, restore or remove them (a reason except to restore; approve
 * and reject remain for older waiting rows); the owner is told. Support only looks.
 */
export function BannerQueue({ role }: { role: AdminRole }) {
  const on = useAdminSession().status === 'authenticated';
  const [status, setStatus] = useState<BannerStatus>('active');
  const q = useInfiniteQuery({
    queryKey: ['banners', status],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminBannerPage>('/admin/banners', { query: { status, ...(pageParam ? { cursor: pageParam } : {}) }, schema: adminBannerPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
  const act = useAct();
  const [acting, setActing] = useState<{ banner: AdminBanner; action: BannerAction } | null>(null);
  const canAct = role !== 'support';
  const banners = q.data?.pages.flatMap((p) => p.items) ?? [];

  async function run(b: AdminBanner, action: BannerAction, reason?: string) {
    await act(() => adminApi.post(`/admin/banners/${b.id}/action`, { action, ...(reason ? { reason } : {}) }), ['banners', 'shop-posts', 'overview'], DONE[action]);
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Area banners"
        subtitle="Banners go live as soon as a Premium shop saves them. Check the picture, the shop and the dates, and pause or remove any that break the rules."
        below={<TabsBar label="Banner status" value={status} onChange={setStatus} items={TABS} />}
      />
      {q.isPending ? (
        <ContentLoading />
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : banners.length === 0 ? (
        <Card>
          <EmptyState icon={<GalleryHorizontal className="size-6" />} title={status === 'pending_review' ? 'Nothing waiting for review' : 'No banners here'} />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2 2xl:grid-cols-3">
          {banners.map((b) => (
            <li key={b.id}>
              <Card className="flex h-full flex-col overflow-hidden">
                <a href={b.image.sizes.lg} target="_blank" rel="noopener noreferrer" aria-label="Open the banner picture">
                  <Img src={b.image.sizes.md} alt="" className="aspect-[8/3] w-full object-cover" />
                </a>
                <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/shops/${b.shop.id}`} className="text-[17px] leading-6 font-bold break-words hover:underline">
                      {b.shop.name}
                    </Link>
                    <StatusBadge tone={STATE[b.state].tone}>{STATE[b.state].label}</StatusBadge>
                    {!b.shop.premium && <Badge tone="danger">Not on Premium now</Badge>}
                  </div>
                  <p className="text-muted text-sm">
                    {b.shop.packageName} · {words(b.shop.status)}
                  </p>
                  <p className="text-muted text-sm">
                    Runs {date(b.startsAt, false)} – {date(b.endsAt)} · {b.offer ? `opens “${b.offer.title}”` : 'opens the shop page'}
                  </p>
                  <p className="text-muted text-sm">
                    Sent <When>{ago(b.createdAt)}</When>
                    {b.reviewedAt && ` · reviewed ${dateTime(b.reviewedAt)}${b.reviewedBy?.name ? ` by ${b.reviewedBy.name}` : ''}`}
                  </p>
                  {b.statusReason && <p className="text-danger text-sm">Reason: {b.statusReason}</p>}
                  {canAct && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      {(Object.keys(BANNER_ACTIONS) as BannerAction[])
                        .filter((a) => (BANNER_ACTIONS[a].from as readonly string[]).includes(b.status))
                        .map((a) => (
                          <Button
                            key={a}
                            size="sm"
                            variant={a === 'approve' || a === 'restore' ? 'primary' : a === 'remove' || a === 'reject' ? 'danger-soft' : 'outline'}
                            onClick={() => (needsReason(a) ? setActing({ banner: b, action: a }) : void run(b, a).catch((e: unknown) => toast.error(errorMessage(e))))}
                          >
                            {LABEL[a]}
                          </Button>
                        ))}
                    </div>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <LoadMore hasMore={q.hasNextPage} loading={q.isFetchingNextPage} onLoadMore={() => void q.fetchNextPage()} />
      <ReasonDialog
        open={acting !== null}
        onClose={() => setActing(null)}
        title={acting ? `${LABEL[acting.action]} banner: ${acting.banner.shop.name}` : ''}
        body="The owner sees your reason."
        confirmLabel={acting ? LABEL[acting.action] : 'Confirm'}
        onConfirm={async (reason) => {
          if (acting) await run(acting.banner, acting.action, reason);
        }}
      />
    </div>
  );
}
