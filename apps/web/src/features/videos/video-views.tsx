'use client';

import { type MyVideo, type VideoCard as VideoCardData } from '@adsapp/shared';
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  cn,
  EmptyState,
  ErrorState,
  Segmented,
  Skeleton,
  Spinner,
} from '@adsapp/ui';
import { BadgeCheck, Clapperboard, Flag, MapPin, Play, Plus, Store, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { LocationPrompt } from '@/features/location/location-prompt';
import { ago, distance, haversine } from '@/lib/format';
import { type ListSort } from '@/queries/community';
import { ShortsViewer } from './shorts-viewer';
import { BackButton } from '@/components/back-button';

/**
 * A YouTube Short (U-24). Adsapp never hosts video: the privacy-enhanced
 * youtube-nocookie player loads only when the person taps play.
 */
export function ShortPlayer({
  youtubeId,
  title,
  thumbnailUrl,
}: {
  youtubeId: string;
  title: string;
  thumbnailUrl: string | null;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[10px] bg-black">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex items-center justify-center"
          aria-label={`Play ${title}`}
        >
          {thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
            <img
              src={thumbnailUrl}
              alt=""
              className="absolute inset-0 size-full object-cover opacity-90"
              loading="lazy"
            />
          )}
          <span className="relative flex size-16 items-center justify-center rounded-full bg-black/60 text-white transition-transform group-hover:scale-110">
            <Play className="size-7 translate-x-0.5 fill-current" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}

export function VideoCard({
  video,
  origin,
  onReport,
}: {
  video: VideoCardData;
  origin: { lat: number; lng: number } | null;
  onReport: () => void;
}) {
  return (
    <article aria-label={video.title}>
      <Card className="flex h-full flex-col gap-3 p-3 sm:p-4">
        <ShortPlayer
          youtubeId={video.youtubeId}
          title={video.title}
          thumbnailUrl={video.thumbnailUrl}
        />
        <div className="flex flex-col gap-1">
          <p className="line-clamp-2 leading-snug font-semibold">{video.caption || video.title}</p>
          <p className="text-muted flex flex-wrap items-center gap-x-1.5 text-sm">
            {video.creator ? (
              <Link
                href={`/creators/${video.creator.id}`}
                className="text-ink inline-flex items-center gap-1 font-medium hover:underline"
              >
                {video.creator.name}
                <BadgeCheck className="text-primary size-4" aria-label="Adsapp creator" />
              </Link>
            ) : (
              <span>{video.channelName}</span>
            )}
            <span>
              · <When>{ago(video.postedAt)}</When>
            </span>
          </p>
          <p className="text-muted flex items-center gap-1 text-sm">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {video.placeName} ·{' '}
              {distance(origin ? haversine(origin, video.location) : video.distanceM)}
            </span>
          </p>
          {video.shop && (
            <Link
              href={`/s/${video.shop.slug}`}
              className="text-primary-ink inline-flex items-center gap-1 text-sm font-semibold hover:underline"
            >
              <Store className="size-3.5" aria-hidden />
              {video.paidPartnership ? `Paid partnership · ${video.shop.name}` : video.shop.name}
            </Link>
          )}
        </div>
        <div className="mt-auto flex items-center justify-end gap-1">
          <ShareButton
            title={video.title}
            text={`${video.caption || video.title} · on Adsapp`}
            path={`/videos/${video.id}`}
          />
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Flag className="size-4" />}
            onClick={onReport}
          >
            Report
          </Button>
        </div>
      </Card>
    </article>
  );
}

const SORTS: { value: ListSort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'distance', label: 'Nearest' },
  { value: 'newest', label: 'Newest' },
];

/**
 * Phones, while the first videos load: the same full-screen black box as ShortsViewer, with its
 * top controls and a faint outline of the video's details, instead of the page header and a grey
 * box that the player then jumps over.
 */
function PhoneVideoLoading({ top }: { top: ReactNode }) {
  return (
    <div
      aria-busy="true"
      className="fixed inset-x-0 top-[var(--mobile-bar,4rem)] bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 bg-black transition-[top] duration-200 ease-out motion-reduce:transition-none md:hidden"
    >
      <div className="absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/60 to-transparent p-3">
        {top}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <Spinner label="Loading videos" />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex animate-pulse flex-col gap-2.5 p-4 motion-reduce:animate-none">
        <div className="flex items-center gap-2">
          <div className="size-9 rounded-full bg-white/15" />
          <div className="h-3.5 w-32 rounded-full bg-white/15" />
        </div>
        <div className="h-3.5 w-3/4 rounded-full bg-white/15" />
        <div className="h-3 w-1/2 rounded-full bg-white/10" />
      </div>
    </div>
  );
}

/** Videos near you (U-24) in a Shorts-style viewer. */
export function VideosFeedView({
  origin,
  items,
  status,
  hasMore,
  loadingMore,
  onLoadMore,
  onRetry,
  sort,
  onSort,
  onReport,
}: {
  origin: { lat: number; lng: number } | null;
  items: VideoCardData[];
  status: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  /** The server's order when none was picked. */
  sort: ListSort;
  onSort: (s: ListSort) => void;
  onReport: (v: VideoCardData) => void;
}) {
  if (!origin && status !== 'loading') return <LocationPrompt />;
  const viewer = status === 'ready' && items.length > 0;
  /** Phones show the full-screen player while loading too, so nothing jumps when it arrives. */
  const phoneFull = viewer || status === 'loading';
  // Sort and post buttons over the video on phones (the page header is hidden there).
  const phoneTop = (
    <div className="flex items-center justify-between gap-2 text-white">
      <div
        role="radiogroup"
        aria-label="Sort by"
        // A dark glass pill so the labels read over light video frames too.
        className="flex gap-0.5 rounded-full bg-black/55 p-1 backdrop-blur-sm"
      >
        {SORTS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sort === o.value}
            onClick={() => onSort(o.value)}
            className={cn(
              'h-8 rounded-full px-3 text-sm font-semibold',
              sort === o.value
                ? 'bg-white text-black'
                : 'text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] hover:bg-white/15',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Link
          href="/videos/mine"
          aria-label="My videos"
          className="flex size-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm"
        >
          <Clapperboard className="size-5" aria-hidden />
        </Link>
        <Link
          href="/videos/new"
          aria-label="Post a video"
          className="bg-primary flex size-10 items-center justify-center rounded-full"
        >
          <Plus className="size-5" aria-hidden />
        </Link>
      </div>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      {/* On phones the viewer fills the screen and carries these controls itself. */}
      <div
        className={cn(
          'flex-wrap items-center gap-3 pt-4 sm:pt-0',
          phoneFull ? 'hidden md:flex' : 'flex',
        )}
      >
        <BackButton fallback="/" />
        <div className="flex min-w-48 flex-1 flex-col">
          <h1 className="text-xl font-semibold sm:text-2xl">Videos near you</h1>
          <p className="text-muted text-sm">Shorts from local creators and shops.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/creator"
            className="rounded-control hover:bg-subtle inline-flex h-11 items-center px-3 text-sm font-semibold"
          >
            Creator programme
          </Link>
          <Link
            href="/videos/mine"
            className="rounded-control hover:bg-subtle inline-flex h-11 items-center px-3 text-sm font-semibold"
          >
            My videos
          </Link>
          <Link
            href="/videos/new"
            className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold text-white"
          >
            <Plus className="size-4" aria-hidden /> Post a video
          </Link>
        </div>
      </div>
      <div className={phoneFull ? 'hidden md:block' : undefined}>
        <Segmented<ListSort>
          label="Sort by"
          size="sm"
          value={sort}
          onChange={onSort}
          options={SORTS}
        />
      </div>
      {status === 'loading' ? (
        <>
          <PhoneVideoLoading top={phoneTop} />
          <Skeleton className="mx-auto hidden aspect-[9/16] h-[calc(100dvh-14rem)] max-w-full md:block" />
        </>
      ) : status === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Clapperboard className="size-6" aria-hidden />}
            title="No videos nearby yet"
            body="Try a bigger radius from the location menu at the top."
          />
        </Card>
      ) : (
        <ShortsViewer
          items={items}
          origin={origin}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={onLoadMore}
          onReport={onReport}
          phoneTop={phoneTop}
        />
      )}
    </div>
  );
}

const STATUS: Record<MyVideo['status'], { label: string; tone: BadgeTone }> = {
  live: { label: 'Live', tone: 'success' },
  hidden: { label: 'Hidden by Adsapp', tone: 'warning' },
  removed: { label: 'Removed by Adsapp', tone: 'danger' },
  unavailable: { label: 'Not on YouTube any more', tone: 'neutral' },
};

export function videoStatus(v: MyVideo) {
  return v.hiddenByOwner && v.status === 'live'
    ? { label: 'Hidden', tone: 'neutral' as BadgeTone }
    : STATUS[v.status];
}

/** My videos (U-26). */
export function MyVideosView({
  videos,
  state,
  onRetry,
  canPost,
  reason,
  onDelete,
}: {
  videos: MyVideo[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  canPost: boolean;
  reason: 'creator_required' | 'blocked' | null;
  onDelete: (v: MyVideo) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-wrap items-center gap-3 pt-4 sm:pt-0">
        <BackButton fallback="/videos" />
        <h1 className="min-w-0 flex-1 text-xl font-semibold sm:text-2xl">My videos</h1>
        {canPost && (
          <Link
            href="/videos/new"
            className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold text-white"
          >
            <Plus className="size-4" aria-hidden /> Post a video
          </Link>
        )}
      </div>
      {state === 'ready' && !canPost && (
        <Card className="p-4 sm:p-[18px]">
          {reason === 'creator_required' ? (
            <p className="text-sm">
              Only approved Adsapp creators post videos.{' '}
              <Link href="/creator" className="text-primary-ink font-semibold hover:underline">
                Join the creator programme
              </Link>
            </p>
          ) : (
            <p className="text-danger text-sm">
              Adsapp stopped this account from posting videos. Contact support if you think this is
              wrong.
            </p>
          )}
        </Card>
      )}
      {state === 'loading' ? (
        <Skeleton className="h-40" />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : videos.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Clapperboard className="size-6" aria-hidden />}
            title="No videos yet"
            body="Share a YouTube Short made around here."
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {videos.map((v) => {
            const s = videoStatus(v);
            return (
              <li key={v.id}>
                <Card className="flex gap-3 p-3 sm:p-4">
                  <div className="aspect-[9/16] w-20 shrink-0 overflow-hidden rounded-[8px] bg-black">
                    {v.thumbnailUrl && (
                      // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
                      <img src={v.thumbnailUrl} alt="" className="size-full object-cover" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Badge tone={s.tone} className="self-start">
                      {s.label}
                    </Badge>
                    <p className="line-clamp-2 font-semibold">{v.caption || v.title}</p>
                    <p className="text-muted text-sm">
                      {v.placeName} · <When>{ago(v.postedAt)}</When>
                    </p>
                    {v.statusReason && (
                      <p className="text-danger text-sm">Reason: {v.statusReason}</p>
                    )}
                    <div className="mt-auto">
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Trash2 className="size-4" />}
                        onClick={() => onDelete(v)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
