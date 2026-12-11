'use client';

import { type MyVideo, type VideoCard as VideoCardData } from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, EmptyState, ErrorState, Segmented, Skeleton } from '@adsapp/ui';
import { BadgeCheck, Clapperboard, Flag, MapPin, Play, Plus, Store, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { LocationPrompt } from '@/features/location/location-prompt';
import { ago, distance, haversine } from '@/lib/format';
import { type ListSort } from '@/queries/community';

/**
 * A YouTube Short (U-24). Adsapp never hosts video: the privacy-enhanced
 * youtube-nocookie player loads only when the person taps play.
 */
export function ShortPlayer({ youtubeId, title, thumbnailUrl }: { youtubeId: string; title: string; thumbnailUrl: string | null }) {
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
        <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 flex items-center justify-center" aria-label={`Play ${title}`}>
          {thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
            <img src={thumbnailUrl} alt="" className="absolute inset-0 size-full object-cover opacity-90" loading="lazy" />
          )}
          <span className="relative flex size-16 items-center justify-center rounded-full bg-black/60 text-white transition-transform group-hover:scale-110">
            <Play className="size-7 translate-x-0.5 fill-current" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}

export function VideoCard({ video, origin, onReport }: { video: VideoCardData; origin: { lat: number; lng: number } | null; onReport: () => void }) {
  return (
    <article aria-label={video.title}>
      <Card className="flex h-full flex-col gap-3 p-3 sm:p-4">
        <ShortPlayer youtubeId={video.youtubeId} title={video.title} thumbnailUrl={video.thumbnailUrl} />
        <div className="flex flex-col gap-1">
          <p className="line-clamp-2 leading-snug font-semibold">{video.caption || video.title}</p>
          <p className="text-muted flex flex-wrap items-center gap-x-1.5 text-sm">
            {video.creator ? (
              <Link href={`/creators/${video.creator.id}`} className="text-ink inline-flex items-center gap-1 font-medium hover:underline">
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
              {video.placeName} · {distance(origin ? haversine(origin, video.location) : video.distanceM)}
            </span>
          </p>
          {video.shop && (
            <Link href={`/s/${video.shop.slug}`} className="text-primary-ink inline-flex items-center gap-1 text-sm font-semibold hover:underline">
              <Store className="size-3.5" aria-hidden />
              {video.paidPartnership ? `Paid partnership · ${video.shop.name}` : video.shop.name}
            </Link>
          )}
        </div>
        <div className="mt-auto flex items-center justify-end gap-1">
          <ShareButton title={video.title} text={`${video.caption || video.title} · on Adsapp`} path={`/videos/${video.id}`} />
          <Button variant="ghost" size="sm" leftIcon={<Flag className="size-4" />} onClick={onReport}>
            Report
          </Button>
        </div>
      </Card>
    </article>
  );
}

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
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-wrap items-center gap-3 pt-4 sm:pt-0">
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="text-2xl font-semibold sm:text-[28px]">Videos near you</h1>
          <p className="text-muted text-[15px]">Shorts from local creators and shops.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/creator" className="rounded-control hover:bg-subtle inline-flex h-11 items-center px-3 text-[15px] font-semibold">
            Creator programme
          </Link>
          <Link href="/videos/mine" className="rounded-control hover:bg-subtle inline-flex h-11 items-center px-3 text-[15px] font-semibold">
            My videos
          </Link>
          <Link href="/videos/new" className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-[15px] font-semibold text-white">
            <Plus className="size-4" aria-hidden /> Post a video
          </Link>
        </div>
      </div>
      <div>
        <Segmented<ListSort>
          label="Sort by"
          size="sm"
          value={sort}
          onChange={onSort}
          options={[
            { value: 'popular', label: 'Popular' },
            { value: 'distance', label: 'Nearest' },
            { value: 'newest', label: 'Newest' },
          ]}
        />
      </div>
      {status === 'loading' ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-[9/16]" />
          ))}
        </div>
      ) : status === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={<Clapperboard className="size-6" aria-hidden />} title="No videos nearby yet" body="Try a bigger radius from the location menu at the top." />
        </Card>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {items.map((v) => (
              <li key={v.id}>
                <VideoCard video={v} origin={origin} onReport={() => onReport(v)} />
              </li>
            ))}
          </ul>
          {hasMore && (
            <Button variant="outline" size="lg" loading={loadingMore} onClick={onLoadMore}>
              Show more videos
            </Button>
          )}
        </>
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
  return v.hiddenByOwner && v.status === 'live' ? { label: 'Hidden', tone: 'neutral' as BadgeTone } : STATUS[v.status];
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
        <h1 className="min-w-0 flex-1 text-2xl font-semibold sm:text-[28px]">My videos</h1>
        {canPost && (
          <Link href="/videos/new" className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-[15px] font-semibold text-white">
            <Plus className="size-4" aria-hidden /> Post a video
          </Link>
        )}
      </div>
      {state === 'ready' && !canPost && (
        <Card className="p-4 sm:p-[18px]">
          {reason === 'creator_required' ? (
            <p className="text-[15px]">
              Only approved Adsapp creators post videos.{' '}
              <Link href="/creator" className="text-primary-ink font-semibold hover:underline">
                Join the creator programme
              </Link>
            </p>
          ) : (
            <p className="text-danger text-[15px]">Adsapp stopped this account from posting videos. Contact support if you think this is wrong.</p>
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
          <EmptyState icon={<Clapperboard className="size-6" aria-hidden />} title="No videos yet" body="Share a YouTube Short made around here." />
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
                    {v.statusReason && <p className="text-danger text-sm">Reason: {v.statusReason}</p>}
                    <div className="mt-auto">
                      <Button size="sm" variant="ghost" leftIcon={<Trash2 className="size-4" />} onClick={() => onDelete(v)}>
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
