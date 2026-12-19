'use client';

import { EVENT_CATEGORY_LABELS, type EventPage, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, StickyActionBar } from '@adsapp/ui';
import { CalendarDays, Check, Flag, MapPin } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { BackButton } from '@/components/back-button';
import { LikeButton } from '@/components/like-button';
import { PhotoFrame } from '@/components/photo-frame';
import { PostMenu } from '@/components/post-menu';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { date, distance, fullDate, haversine, monthDay, startsIn, time } from '@/lib/format';
import { env } from '@/lib/env';
import { useBrowseLocation } from '@/lib/location';
import { useGoing, useLike } from '@/queries/actions';
import { photosOf } from './event-views';

/** Google Calendar's "add event" link: opens the app on Android, the site elsewhere. */
function calendarLink(e: EventPage, url: string): string {
  const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${utc(e.startsAt)}/${utc(e.endsAt)}`,
    details: `${e.description}\n\n${url}`,
    location: e.placeName,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

const directionsLink = (e: EventPage) =>
  `https://www.google.com/maps/dir/?api=1&destination=${e.location.lat},${e.location.lng}`;

/** "Tue, 22 Dec 2026" + "9:00 AM – 2:00 PM"; over several days both dates on the first line. */
function whenLines(startsAt: string, endsAt: string): [string, string] {
  const oneDay = date(startsAt) === date(endsAt);
  return oneDay
    ? [fullDate(startsAt), `${time(startsAt)} – ${time(endsAt)}`]
    : [
        `${date(startsAt, false)} – ${date(endsAt)}`,
        `Starts ${time(startsAt)} · ends ${time(endsAt)}`,
      ];
}

/**
 * A shared event link (U-19, U-30; design of 19 Dec 2026). Phones: the photo
 * across the screen with round buttons on it, the details on a white sheet
 * over its bottom edge, and like + "I'm going" in a bar above the tab bar.
 * From `md`: a card; when the card is wide enough (container query), the
 * photo on the left and the details on the right, else one column.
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
  const [whenDay, whenTime] = whenLines(event.startsAt, event.endsAt);
  const away = location ? haversine(location, event.location) : null;
  const by = event.postedBy;
  const posterName = by.shop?.name ?? by.name;
  const menu = <PostMenu target={{ type: 'event', id: event.id }} what="event" />;

  const actions = (
    <>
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
    </>
  );

  return (
    <Card className="@container flex flex-col gap-4 max-md:-mx-3 max-md:-mt-3 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 max-md:shadow-none md:p-6">
      {/* Tablet and laptop: back, where it came from, share and more. */}
      <div className="hidden items-center gap-3 md:flex">
        <BackButton fallback="/events" className="bg-canvas hover:bg-canvas-hover" />
        <Link href="/events" className="text-muted hover:text-ink text-sm">
          Events near you
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ShareButton
            variant="button"
            {...share}
            className="bg-canvas hover:bg-canvas-hover rounded-full border-0"
          />
          <span className="bg-canvas rounded-full">{menu}</span>
        </div>
      </div>

      <div className="grid md:gap-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @2xl:gap-8">
        <div className="relative md:self-start">
          {photos.length > 0 ? (
            <PhotoFrame
              photos={photos}
              alt={event.title}
              onDoubleTap={like.like}
              priority
              className="max-md:max-w-none max-md:rounded-none md:rounded-[20px]"
            />
          ) : (
            <div className="bg-subtle aspect-[4/5] md:rounded-[20px]" />
          )}
          {/* Phones: round buttons over the photo. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 p-3 md:hidden">
            <BackButton overlay fallback="/events" className="pointer-events-auto" />
            <div className="pointer-events-auto ml-auto flex items-center gap-2">
              <ShareButton {...share} className="bg-surface/85 hover:bg-surface backdrop-blur-sm" />
              <span className="bg-surface/85 rounded-full backdrop-blur-sm">{menu}</span>
            </div>
          </div>
        </div>

        <div className="bg-surface relative flex flex-col gap-5 max-md:-mt-6 max-md:rounded-t-[24px] max-md:px-4 max-md:pt-5 max-md:pb-2">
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
                  <When>{startsIn(event.startsAt, event.endsAt)}</When>
                </span>
                {going.goingCount > 0 && (
                  <span className="text-muted">
                    · {going.goingCount.toLocaleString('en-IN')} going
                  </span>
                )}
              </p>
              <h1 className="text-2xl leading-tight font-bold break-words sm:text-3xl">
                {event.title}
              </h1>
            </div>
          </div>

          <div className="border-line divide-line rounded-card divide-y border px-4">
            <InfoRow
              icon={<CalendarDays className="size-5" aria-hidden />}
              title={whenDay}
              sub={whenTime}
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

          <div className="hidden gap-3 md:flex">{actions}</div>
        </div>
      </div>

      <StickyActionBar className="md:hidden">{actions}</StickyActionBar>
    </Card>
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
