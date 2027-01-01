'use client';

import {
  EVENT_CATEGORY_LABELS,
  type EventPage,
  imageSrcSet,
  type PhotoShape,
} from '@adsapp/shared';
import { Avatar, Badge, Button, cn, StickyActionBar } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { CalendarDays, Flag, MapPin } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { LikeButton } from '@/components/like-button';
import { PhotoFrame } from '@/components/photo-frame';
import { PhotoPage } from '@/components/photo-page';
import { PostMenu } from '@/components/post-menu';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { distance, fullDate, haversine, monthDay, startsIn, time } from '@/lib/format';
import { env } from '@/lib/env';
import { useBrowseLocation } from '@/lib/location';
import { useGoing, useLike } from '@/queries/actions';
import { photosOf } from './event-views';

/** Google Calendar's "add event" link: opens the app on Android, the site elsewhere. */
function calendarLink(e: EventPage, url: string): string {
  const utc = (at: string | number) => new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    // Events have no end time; an hour, as calendars do. The person can change it.
    dates: `${utc(e.startsAt)}/${utc(new Date(e.startsAt).getTime() + 3_600_000)}`,
    details: `${e.description}\n\n${url}`,
    location: e.placeName,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

const directionsLink = (e: EventPage) =>
  `https://www.google.com/maps/dir/?api=1&destination=${e.location.lat},${e.location.lng}`;

/** How tall the photo is across a phone's screen, by the shape its poster picked. */
const PHOTO_HEIGHT: Record<PhotoShape, string> = {
  tall: '125vw',
  square: '100vw',
  wide: '56.25vw',
};

/**
 * A shared event link (U-19, U-30; design of 19 Dec 2026). The photo across the top with round
 * buttons on it, and the details on a white part that slides up over it as the page scrolls,
 * like a doctor's booking page (owner, 30 Dec 2026; PhotoPage). Like and "I'm going" stay in the
 * bar at the bottom.
 */
export function EventView({ event, onReport }: { event: EventPage; onReport: () => void }) {
  const like = useLike('events', event.id, { liked: event.liked, likeCount: event.likeCount });
  const going = useGoing(event.id, { going: event.going, goingCount: event.goingCount });
  const { location } = useBrowseLocation();
  const photos = photosOf(event);
  const path = `/events/${event.id}`;
  const share = {
    title: event.title,
    text: `${event.title} · ${event.placeName} on Adsapp`,
    path,
  };
  const { month, day } = monthDay(event.startsAt);
  const away = location ? haversine(location, event.location) : null;
  const by = event.postedBy;
  const posterName = by.shop?.name ?? by.name;
  // No photo: a low band, so the details come first.
  const shape = photos.length > 0 ? (event.photoShape ?? 'tall') : 'wide';

  return (
    <PhotoPage
      label={event.title}
      title={event.title}
      fallback="/events"
      actions={(round) => (
        <div className="flex items-center gap-2">
          <ShareButton {...share} className={round} />
          <span className={cn('rounded-full', round)}>
            <PostMenu target={{ type: 'event', id: event.id }} what="event" />
          </span>
        </div>
      )}
      photo={
        <div className="hero-photo">
          {photos.length > 0 ? (
            <PhotoFrame
              photos={photos}
              shape={shape}
              alt={event.title}
              onDoubleTap={like.like}
              priority
              underSheet
              className="rounded-none max-sm:max-w-none"
            />
          ) : (
            <div className="text-muted flex aspect-video items-center justify-center">
              <CalendarDays className="size-16" aria-hidden />
            </div>
          )}
        </div>
      }
      // Beside a Tall or Square photo from `sm`.
      photoClassName="bg-primary-soft"
      photoHeight={PHOTO_HEIGHT[shape]}
      footer={
        <StickyActionBar>
          <LikeButton
            liked={like.liked}
            likeCount={like.likeCount}
            onToggle={like.toggle}
            className="border-line rounded-control h-12 border px-4"
          />
          <Button
            size="lg"
            variant={going.going ? 'soft' : 'primary'}
            aria-pressed={going.going}
            leftIcon={going.going ? <Check className="size-5" aria-hidden /> : undefined}
            onClick={going.toggle}
            className="flex-1"
          >
            {going.going ? 'You’re going' : 'I’m going'}
          </Button>
        </StickyActionBar>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          aria-hidden
          className="border-line flex w-14 shrink-0 flex-col overflow-hidden rounded-[12px] border text-center shadow-sm"
        >
          <span className="bg-primary py-0.5 text-[11px] font-bold tracking-wider text-white">
            {month}
          </span>
          <span className="py-2 text-2xl leading-none font-bold">{day}</span>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {event.category !== 'other' && (
              <Badge tone="warning" className="font-semibold">
                {EVENT_CATEGORY_LABELS[event.category]}
              </Badge>
            )}
            <span className="text-warning font-semibold">
              <When>{startsIn(event.startsAt)}</When>
            </span>
            {/* No "N going" count for people viewing the event (22 Dec 2026); the poster sees it in
                    My events. */}
          </p>
          <h1 className="text-2xl leading-tight font-bold break-words sm:text-3xl">
            {event.title}
          </h1>
        </div>
      </div>

      <div className="border-line divide-line rounded-card divide-y border px-4">
        <InfoRow
          icon={<CalendarDays className="size-5" aria-hidden />}
          title={fullDate(event.startsAt)}
          sub={`Starts ${time(event.startsAt)}`}
          action={
            <a
              href={calendarLink(event, `${env.siteUrl}${path}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary-soft text-primary-ink hover:bg-primary-soft-hover flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap"
            >
              Add to calendar
            </a>
          }
        />
        <InfoRow
          icon={<MapPin className="size-5" aria-hidden />}
          title={event.placeName}
          sub={away != null ? `${distance(away)} away` : null}
          action={
            <a
              href={directionsLink(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-canvas text-ink hover:bg-canvas-hover flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap"
            >
              Directions
            </a>
          }
        />
      </div>

      <section className="flex flex-col gap-1.5">
        <h2 className="text-base font-semibold">About</h2>
        <p className="text-ink/80 text-sm leading-relaxed break-words whitespace-pre-line">
          {event.description}
        </p>
      </section>

      <div className="border-line flex items-center justify-between gap-3 border-t pt-4">
        <PostedBy by={by} name={posterName} />
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Flag className="size-4" />}
          onClick={onReport}
          className="text-muted"
        >
          Report
        </Button>
      </div>
    </PhotoPage>
  );
}

function InfoRow({
  icon,
  title,
  sub,
  action,
}: {
  icon: ReactNode;
  title: string;
  sub: string | null;
  action: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <span className="bg-primary-soft text-primary-ink flex size-11 shrink-0 items-center justify-center rounded-[12px]">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{title}</p>
        {sub && <p className="text-muted text-sm">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

function PostedBy({ by, name }: { by: EventPage['postedBy']; name: string }) {
  const body = (
    <>
      <Avatar
        src={by.shop?.logo?.sizes.sm}
        srcSet={by.shop ? imageSrcSet(by.shop.logo) : undefined}
        name={name}
      />
      <span className="min-w-0">
        <span className="text-muted block text-sm">Posted by</span>
        <span className="block truncate font-semibold">{name}</span>
      </span>
    </>
  );
  return by.shop ? (
    <Link href={`/s/${by.shop.slug}`} className="flex min-w-0 items-center gap-3 hover:underline">
      {body}
    </Link>
  ) : (
    <div className="flex min-w-0 items-center gap-3">{body}</div>
  );
}
