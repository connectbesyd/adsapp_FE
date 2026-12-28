'use client';

import { type AdminRole, type AdminShopPost, type AdminShopPostPage, type ShopPostAction, type ShopPostState, type ShopPostType, type ShopPostView } from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, CardHeader, cn, EmptyState, ErrorState, Img, Skeleton, Tabs } from '@adsapp/ui';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { type AppIcon, CalendarHeart, Clapperboard, Flag, GalleryHorizontal, Package, TicketPercent } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge } from '@/components/status';
import { ManyReporters, ReasonChips, ReportFold } from '@/features/moderation/report-parts';
import { env } from '@/lib/env';
import { date, dateTime, plural, rupees } from '@/lib/format';
import { useAct, useShopPosts } from '@/lib/queries';
import { actOnPost } from '@/lib/shop-posts';

const KINDS: { type: ShopPostType; label: string; one: string; icon: AppIcon; empty: string }[] = [
  { type: 'offer', label: 'Offers & coupons', one: 'Offer', icon: TicketPercent, empty: 'No offers or coupons published yet' },
  { type: 'item', label: 'Items', one: 'Item', icon: Package, empty: 'No items' },
  { type: 'banner', label: 'Banners', one: 'Banner', icon: GalleryHorizontal, empty: 'No area banners' },
  { type: 'event', label: 'Events', one: 'Event', icon: CalendarHeart, empty: 'No events for this shop' },
  { type: 'video', label: 'Videos', one: 'Video', icon: Clapperboard, empty: 'No videos of this shop' },
];
const kindOf = (type: ShopPostType) => KINDS.find((k) => k.type === type)!;

const STATE: Record<ShopPostState, { label: string; tone: BadgeTone }> = {
  live: { label: 'Live', tone: 'success' },
  scheduled: { label: 'Starts later', tone: 'primary' },
  paused: { label: 'Paused', tone: 'warning' },
  hidden: { label: 'Hidden by the shop', tone: 'neutral' },
  suspended: { label: 'Suspended', tone: 'danger' },
  removed: { label: 'Removed', tone: 'danger' },
  ended: { label: 'Ended', tone: 'neutral' },
  unavailable: { label: 'Gone from YouTube', tone: 'neutral' },
};

const LABEL: Record<ShopPostAction, string> = { dismiss: 'Dismiss reports', suspend: 'Suspend', restore: 'Restore', remove: 'Remove' };
/** Support only asks; the super admin decides. */
const ASK: Partial<Record<ShopPostAction, string>> = { suspend: 'Request suspension', remove: 'Request removal' };
const DONE: Record<ShopPostAction, string> = { dismiss: 'Reports dismissed', suspend: 'Suspended', restore: 'Restored', remove: 'Removed' };
const isDanger = (a: ShopPostAction) => a === 'suspend' || a === 'remove';

const labelOf = (a: ShopPostAction, role: AdminRole) => (role === 'support' && ASK[a]) || LABEL[a];
const nameOf = (p: AdminShopPost) => p.title ?? (p.type === 'banner' ? 'Banner for the shop page' : 'No title');

function explain(p: AdminShopPost, a: ShopPostAction, role: AdminRole): string {
  if (role === 'support') return 'Nothing changes yet: the super admin gets your request and decides.';
  const who = p.poster || p.type === 'event' ? 'The person who posted it' : 'The owner';
  switch (a) {
    case 'dismiss':
      return 'The post stays as it is. The people who reported it are told.';
    case 'suspend':
      return `Customers can’t see it until somebody on the team restores it. ${who} reads your reason.`;
    case 'restore':
      return `Customers see it again, if its dates and the shop allow it. ${who} is told.`;
    case 'remove':
      return `It is gone for customers and can’t be brought back.${p.type === 'event' ? ' The event fee is not refunded.' : ''} ${who} reads your reason.`;
  }
}

type PostAct = (post: AdminShopPost, action: ShopPostAction, note: string) => Promise<void>;

/** Runs a post's button and refreshes every list the post is in. */
export function usePostAct(shopId: string): PostAct {
  const act = useAct();
  return async (post, action, note) => {
    await act(() => actOnPost(shopId, post, action, note), ['shop-posts', 'shop', 'moderation', 'event-moderation', 'video-moderation', 'banners', 'approvals', 'overview'], DONE[action]);
  };
}

/** The shop's posts with their reports (A-05, A-11): suspend, restore or remove one without touching the shop. */
export function ShopPosts({ shop, role }: { shop: { id: string; slug: string }; role: AdminRole }) {
  const [type, setType] = useState<ShopPostView>('offer');
  const q = useShopPosts(shop.id, type);
  const act = usePostAct(shop.id);
  return (
    <ShopPostsView
      slug={shop.slug}
      role={role}
      type={type}
      onType={setType}
      counts={q.data?.pages.at(-1)?.counts ?? []}
      // The kind before stays on screen while the next one loads, so its rows must not pass for this one's.
      posts={q.isPlaceholderData ? [] : (q.data?.pages.flatMap((p) => p.posts) ?? [])}
      state={q.isError ? 'error' : q.isPending || q.isPlaceholderData ? 'loading' : 'ready'}
      onRetry={() => void q.refetch()}
      hasMore={q.hasNextPage}
      loadingMore={q.isFetchingNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onAct={act}
    />
  );
}

export function ShopPostsView({
  slug,
  role,
  type,
  onType,
  counts,
  posts,
  state,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
  onAct,
}: {
  slug: string;
  role: AdminRole;
  type: ShopPostView;
  onType: (t: ShopPostView) => void;
  counts: AdminShopPostPage['counts'];
  posts: AdminShopPost[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onAct: PostAct;
}) {
  const [acting, setActing] = useState<ActingOn | null>(null);
  const reported = counts.reduce((n, c) => n + c.reportedPosts, 0);
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-col gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <CardHeader title="Posts" />
        <p className="text-muted -mt-2 text-sm">Reported posts come first. A report never takes a post down by itself.</p>
        <Tabs
          label="Kinds of posts"
          value={type}
          onChange={onType}
          className="-mx-2"
          items={[
            ...KINDS.map((k) => {
              const c = counts.find((x) => x.type === k.type);
              return { value: k.type, label: <TabLabel label={k.label} reports={c?.openReports ?? 0} />, count: c?.posts };
            }),
            { value: 'reported' as const, label: <ReportsTabLabel posts={reported} />, count: counts.length > 0 && reported === 0 ? 0 : undefined },
          ]}
        />
      </div>
      {state === 'loading' ? (
        <PostsLoading />
      ) : state === 'error' ? (
        <ErrorState onRetry={onRetry} />
      ) : posts.length === 0 ? (
        <NoPosts type={type} />
      ) : (
        <ul className="divide-line flex flex-col divide-y">
          {posts.map((p) => (
            <PostRow key={p.id} post={p} slug={slug} showKind={type === 'reported'} role={role} onAct={(action) => setActing({ post: p, action })} />
          ))}
        </ul>
      )}
      {state === 'ready' && hasMore && (
        <div className="border-line flex justify-center border-t p-4">
          <LoadMore hasMore loading={loadingMore} onLoadMore={onLoadMore} />
        </div>
      )}
      <PostActionDialog acting={acting} role={role} onClose={() => setActing(null)} onAct={onAct} />
    </Card>
  );
}

export interface ActingOn {
  post: AdminShopPost;
  action: ShopPostAction;
}

/** Asks for the reason before a post's button does anything. */
export function PostActionDialog({ acting, role, onClose, onAct }: { acting: ActingOn | null; role: AdminRole; onClose: () => void; onAct: PostAct }) {
  return (
    <ReasonDialog
      open={acting !== null}
      onClose={onClose}
      title={acting ? `${labelOf(acting.action, role)}: ${nameOf(acting.post)}` : ''}
      body={acting && explain(acting.post, acting.action, role)}
      confirmLabel={!acting ? 'Confirm' : role === 'support' ? 'Send request' : LABEL[acting.action]}
      tone={acting && isDanger(acting.action) ? 'danger' : 'primary'}
      onConfirm={async (note) => {
        if (acting) await onAct(acting.post, acting.action, note);
      }}
    />
  );
}

function NoPosts({ type }: { type: ShopPostView }) {
  if (type === 'reported') {
    return (
      <EmptyState
        icon={<Flag className="size-6" />}
        title="No reported posts"
        body={
          <>
            Reports about the shop itself are on the{' '}
            <Link href="/moderation" className="text-primary-ink font-semibold hover:underline">
              Reports page
            </Link>
            .
          </>
        }
      />
    );
  }
  const { icon: Icon, empty } = kindOf(type);
  return <EmptyState icon={<Icon className="size-6" />} title={empty} />;
}

function PostsLoading() {
  return (
    <div role="status" className="divide-line flex flex-col divide-y">
      <span className="sr-only">Loading</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4 p-4 sm:px-5">
          <Skeleton className="size-20 shrink-0 rounded-[12px] sm:size-24" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5 rounded-full" />
            <Skeleton className="h-3 w-3/5 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function TabLabel({ label, reports }: { label: string; reports: number }) {
  if (reports === 0) return label;
  return (
    <span className="inline-flex items-center gap-1.5">
      {label}{' '}
      <Badge tone="danger">{plural(reports, 'report')}</Badge>
    </span>
  );
}

/** Red, so the shop's reported posts stand out from the kinds of posts. */
function ReportsTabLabel({ posts }: { posts: number }) {
  return (
    <span className="text-danger inline-flex items-center gap-1.5">
      <Flag className="size-4" aria-hidden />
      Reports {posts > 0 && <Badge tone="danger">{posts}</Badge>}
    </span>
  );
}

/** A post's buttons: what the API says this person can do now. */
export function PostButtons({ post: p, role, onAct, className }: { post: AdminShopPost; role: AdminRole; onAct: (a: ShopPostAction) => void; className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-2 empty:hidden', className)}>
      {p.actions.map((a) => (
        <Button key={a} size="sm" variant={a === 'remove' ? 'danger-soft' : a === 'restore' ? 'primary' : 'outline'} aria-label={`${labelOf(a, role)}: ${nameOf(p)}`} onClick={() => onAct(a)}>
          {labelOf(a, role)}
        </Button>
      ))}
    </div>
  );
}

function PostRow({ post: p, slug, showKind, role, onAct }: { post: AdminShopPost; slug: string; showKind: boolean; role: AdminRole; onAct: (a: ShopPostAction) => void }) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:px-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <PostInfo post={p} slug={slug} showKind={showKind} />
        <PostButtons post={p} role={role} onAct={onAct} className="lg:justify-end" />
      </div>
      <PostReports post={p} />
    </li>
  );
}

/** What the post looks like and says. `large` = on its own in a sheet: a bigger picture and all of its text. */
export function PostInfo({ post: p, slug, showKind, large = false }: { post: AdminShopPost; slug: string; showKind: boolean; large?: boolean }) {
  const link = publicLink(p, slug);
  return (
    <div className={cn('flex min-w-0 flex-1 gap-3 sm:gap-4', p.type === 'banner' && 'max-sm:flex-col')}>
      <Picture post={p} icon={kindOf(p.type).icon} large={large} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-bold break-words">{nameOf(p)}</p>
          <StatusBadge tone={STATE[p.state].tone}>{STATE[p.state].label}</StatusBadge>
          {p.kind === 'coupon' ? <Badge tone="primary">Coupon only</Badge> : showKind && <Badge tone="neutral">{kindOf(p.type).one}</Badge>}
          <ManyReporters count={p.reporters} />
          {p.requested && <Badge tone="warning">Waiting for the super admin</Badge>}
        </div>
        <p className="text-muted text-sm">{facts(p)}</p>
        {p.text && <p className={cn('text-sm break-words', !large && 'line-clamp-2')}>{p.text}</p>}
        {p.stateReason && <p className="text-danger text-sm break-words">Reason: {p.stateReason}</p>}
        {p.photos.length > 1 && (
          <div className="flex gap-1.5 pt-1">
            {p.photos.slice(1).map((m, i) => (
              <PhotoLink key={m.key} href={m.sizes.lg} label={`Open photo ${i + 2} of ${nameOf(p)}`}>
                <Img src={m.sizes.sm} alt="" className="size-11 rounded-[8px] object-cover" />
              </PhotoLink>
            ))}
          </div>
        )}
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="text-primary-ink inline-flex items-center gap-1 self-start text-sm font-semibold hover:underline pointer-coarse:min-h-11">
            {p.type === 'video' ? 'Watch on YouTube' : 'See it in the app'} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </div>
    </div>
  );
}

export function PostReports({ post: p, defaultOpen }: { post: AdminShopPost; defaultOpen?: boolean }) {
  if (p.openReports === 0) return null;
  return (
    <ReportFold
      danger
      defaultOpen={defaultOpen}
      before={<ReasonChips reasons={p.reasons} />}
      total={p.openReports}
      reports={p.reports.map((r) => ({ ...r, about: p.type === 'offer' && r.targetType === 'coupon' && 'its coupon' }))}
    />
  );
}

/** Only what customers can open now; items and banners have no page of their own. */
function publicLink(p: AdminShopPost, slug: string): string | null {
  if (p.type === 'video') return p.youtubeId && p.state !== 'unavailable' ? `https://www.youtube.com/watch?v=${p.youtubeId}` : null;
  if (p.state !== 'live') return null;
  if (p.type === 'offer') return `${env.webUrl}/s/${slug}/offers/${p.id}`;
  if (p.type === 'event') return `${env.webUrl}/events/${p.id}`;
  return null;
}

/** The grey line: price or discount, dates, likes. */
function facts(p: AdminShopPost): string {
  const parts: (string | false | null)[] = [p.discountLabel];
  if (p.price !== null) parts.push(p.offerPrice !== null ? `${rupees(p.offerPrice)} instead of ${rupees(p.price)}` : rupees(p.price));
  if (p.type === 'event' && p.from && p.to) parts.push(`Event on ${dateTime(p.from)}`, `post shows until ${date(p.to)}`);
  else if (p.from && p.to) parts.push(`${date(p.from, false)} – ${date(p.to)}`);
  else parts.push(`Added ${date(p.createdAt)}`);
  if (p.type === 'banner') parts.push(p.title ? 'opens this offer' : 'opens the shop page');
  if (p.poster) parts.push(`posted by ${p.poster.name ?? 'a user'}, tagged this shop`);
  if (p.likeCount) parts.push(plural(p.likeCount, 'like'));
  return parts.filter(Boolean).join(' · ');
}

function PhotoLink({ href, label, className, children }: { href: string; label: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cn('shrink-0 overflow-hidden rounded-[8px]', className)}>
      {children}
    </a>
  );
}

const TILE = 'bg-canvas text-muted flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] sm:size-24';

/** The whole picture, never cut: the team judges what customers see. */
function Picture({ post: p, icon: Icon, large }: { post: AdminShopPost; icon: AppIcon; large: boolean }) {
  const cover = p.photos[0];
  const tile = cn(TILE, large && 'size-28 sm:size-44');
  if (cover) {
    return (
      <PhotoLink href={cover.sizes.lg} label={`Open the picture of ${nameOf(p)}`} className={cn(tile, p.type === 'banner' && 'aspect-[8/3] h-auto w-full sm:h-auto sm:w-60')}>
        <Img src={p.type === 'banner' || large ? cover.sizes.md : cover.sizes.sm} alt="" className="size-full object-contain" />
      </PhotoLink>
    );
  }
  return (
    <span className={tile}>
      {p.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
        <img src={p.thumbnailUrl} alt="" className="size-full object-contain" />
      ) : (
        <Icon className="size-7" aria-hidden />
      )}
    </span>
  );
}
