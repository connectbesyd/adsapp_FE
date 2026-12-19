'use client';

import {
  type EventCard as EventCardData,
  type EventPage,
  type MyEvent,
  imageSrcSet,
} from '@adsapp/shared';
import {
  Avatar,
  Badge,
  type BadgeTone,
  Button,
  Card,
  cn,
  EmptyState,
  ErrorState,
  Skeleton,
} from '@adsapp/ui';
import { CalendarDays, CalendarPlus, Flag, MapPin, Pencil, Search, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  FULL_WIDTH_ON_PHONE,
  PLAIN_ON_PHONE,
  POST_ACTIONS,
  POST_CARD,
  POST_LIST,
  POST_PHOTO,
  POST_ROW,
} from '@/components/feed-post';
import { LikeButton } from '@/components/like-button';
import { PhotoFrame } from '@/components/photo-frame';
import { PhotoViewer } from '@/components/photo-viewer';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { LocationPrompt } from '@/features/location/location-prompt';
import { date, dateTime, distance, haversine, plural, rupees, time } from '@/lib/format';
import { type ListSort } from '@/queries/community';
import { useLike } from '@/queries/actions';
import { BackButton } from '@/components/back-button';
import { EventFilterBar } from './event-filter-bar';
import { PostMenu } from '@/components/post-menu';

/** "14 Dec at 6:00 PM – 9:00 PM", or both dates when it runs over days (India time). */
export function eventWhen(startsAt: string, endsAt: string): string {
  return date(startsAt, false) === date(endsAt, false)
    ? `${dateTime(startsAt)} – ${time(endsAt)}`
    : `${dateTime(startsAt)} – ${dateTime(endsAt)}`;
}

function photosOf(e: { images: EventCardData['images']; poster: EventCardData['poster'] }) {
  return e.images.length ? e.images : e.poster ? [e.poster] : [];
}

/**
 * One event in the feed (U-30): photos, title, when and where, then like and share under the
 * photo (18 Dec 2026, like the offer card). On phones it reads like a social feed post (feed-post.ts).
 */
export function EventCard({
  event,
  origin,
}: {
  event: EventCardData;
  origin: { lat: number; lng: number } | null;
}) {
  const href = `/events/${event.id}`;
  const like = useLike('events', event.id, { liked: event.liked, likeCount: event.likeCount });
  // A photo opens full screen on top of the feed (14 Dec 2026); the title opens the event.
  const [viewing, setViewing] = useState<number | null>(null);
  const by = event.postedBy;
  return (
    <article aria-label={event.title}>
      <Card className={POST_CARD}>
        <header className={cn('flex items-center gap-3', POST_ROW)}>
          {by.shop ? (
            <Link href={`/s/${by.shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar
                src={by.shop.logo?.sizes.sm}
                srcSet={imageSrcSet(by.shop.logo)}
                name={by.shop.name}
                size="md"
              />
              <p className="line-clamp-2 text-sm font-semibold break-words">{by.shop.name}</p>
            </Link>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={by.name} size="md" />
              <p className="line-clamp-2 text-sm font-semibold break-words">{by.name}</p>
            </div>
          )}
          <PostMenu target={{ type: 'event', id: event.id }} what="event" />
        </header>
        <Link href={href} className={cn('flex flex-col gap-1.5', POST_ROW)}>
          <h2 className="text-base leading-snug font-semibold break-words">{event.title}</h2>
          <p className="text-muted flex items-center gap-1.5 text-sm">
            <CalendarDays className="size-4 shrink-0" aria-hidden />
            <When>{eventWhen(event.startsAt, event.endsAt)}</When>
          </p>
          <p className="text-muted flex items-center gap-1.5 text-sm">
            <MapPin className="size-4 shrink-0" aria-hidden />
            <span className="truncate">
              {event.placeName} ·{' '}
              {distance(origin ? haversine(origin, event.location) : event.distanceM)}
            </span>
          </p>
        </Link>
        {photosOf(event).length > 0 && (
          <PhotoFrame
            photos={photosOf(event)}
            alt={event.title}
            onTap={setViewing}
            onDoubleTap={like.like}
            className={POST_PHOTO}
          />
        )}
        {viewing !== null && (
          <PhotoViewer
            photos={photosOf(event)}
            start={viewing}
            alt={event.title}
            link={{ href, label: 'View event' }}
            onClose={() => setViewing(null)}
          />
        )}
        <footer className={POST_ACTIONS}>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LikeButton
              liked={like.liked}
              likeCount={like.likeCount}
              onToggle={like.toggle}
              variant="round"
              className={PLAIN_ON_PHONE}
            />
            <ShareButton
              title={event.title}
              text={`${event.title} · ${event.placeName} on Adsapp`}
              path={href}
              className={PLAIN_ON_PHONE}
            />
          </div>
        </footer>
      </Card>
    </article>
  );
}

export function EventsFeedView({
  origin,
  items,
  status,
  hasMore,
  loadingMore,
  onLoadMore,
  onRetry,
  sort,
  onSort,
  q,
  onQ,
}: {
  origin: { lat: number; lng: number } | null;
  items: EventCardData[];
  status: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  sort: ListSort;
  onSort: (s: ListSort) => void;
  q: string;
  onQ: (q: string) => void;
}) {
  if (!origin && status !== 'loading') return <LocationPrompt />;
  return (
    // Same layout as home's feed (18 Dec 2026): white section cards, edge to edge with square
    // corners on phones, a small grey gap between them, rounded cards from `sm` up.
    <div className="flex flex-col gap-3 sm:gap-4">
      <Card
        className={cn(
          'flex flex-col gap-4 p-4 max-sm:mt-2 sm:flex-row sm:items-center sm:p-[18px]',
          FULL_WIDTH_ON_PHONE,
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="text-xl font-bold sm:text-2xl">Events near you</h1>
          <p className="text-muted text-sm">Fairs, concerts, sales and more around you.</p>
        </div>
        {/* Phones: two equal buttons under the title; wider screens: on the title's right. */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <Link
            href="/events/mine"
            className="rounded-control border-line hover:bg-subtle inline-flex h-11 items-center justify-center border px-4 text-sm font-semibold"
          >
            My events
          </Link>
          <Link
            href="/events/new"
            className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-white"
          >
            <CalendarPlus className="size-4" aria-hidden /> Post an event
          </Link>
        </div>
      </Card>
      {/* Search and filter chips in two white cards, like home (19 Dec 2026). */}
      <div className={cn('bg-surface rounded-card p-2.5', FULL_WIDTH_ON_PHONE)}>
        <label className="relative block">
          <span className="sr-only">Search events</span>
          <Search
            className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
            aria-hidden
          />
          <input
            type="search"
            enterKeyHint="search"
            placeholder="Search events or places"
            value={q}
            onChange={(e) => onQ(e.target.value)}
            maxLength={60}
            className="placeholder:text-muted bg-surface border-line focus:ring-primary/50 h-11 w-full rounded-[12px] border pr-10 pl-12 text-base focus:ring-2 focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onQ('')}
              className="text-muted hover:bg-subtle absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>
      <Card className={cn('px-3 py-2.5 sm:px-4', FULL_WIDTH_ON_PHONE)}>
        <EventFilterBar sort={sort} onSort={onSort} />
      </Card>
      {status === 'loading' ? (
        <>
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </>
      ) : status === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarDays className="size-6" aria-hidden />}
            title={q.trim().length >= 2 ? 'No events match your search' : 'No events nearby yet'}
            body="Try a bigger radius from the location menu, or post your own event."
            action={
              <Link href="/events/new" className="text-primary-ink font-semibold hover:underline">
                Post an event
              </Link>
            }
          />
        </Card>
      ) : (
        <section aria-label="Events" className={POST_LIST}>
          {items.map((e) => (
            <EventCard key={e.id} event={e} origin={origin} />
          ))}
          {hasMore && (
            <Button variant="outline" size="lg" loading={loadingMore} onClick={onLoadMore}>
              Show more events
            </Button>
          )}
        </section>
      )}
    </div>
  );
}

/** A shared event link (U-19, U-30). */
export function EventView({ event, onReport }: { event: EventPage; onReport: () => void }) {
  const like = useLike('events', event.id, { liked: event.liked, likeCount: event.likeCount });
  const by = event.postedBy;
  const photos = photosOf(event);
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <Card className="flex flex-col gap-4 overflow-hidden p-4 sm:p-6">
        {photos.length > 0 && (
          <PhotoFrame photos={photos} alt={event.title} onDoubleTap={like.like} priority />
        )}
        <div className="flex items-start gap-3">
          <BackButton fallback="/events" />
          <h1 className="min-w-0 flex-1 self-center text-xl leading-tight font-semibold sm:text-2xl">
            {event.title}
          </h1>
          <LikeButton
            liked={like.liked}
            likeCount={like.likeCount}
            onToggle={like.toggle}
            variant="round"
          />
          <ShareButton
            title={event.title}
            text={`${event.title} · ${event.placeName} on Adsapp`}
            path={`/events/${event.id}`}
          />
        </div>
        {/* Each group holds only its dt and dd (a valid <dl>); the icon sits inside the dt. */}
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="relative pl-8">
            <dt className="text-muted text-sm">
              <CalendarDays className="text-primary absolute top-0.5 left-0 size-5" aria-hidden />
              When
            </dt>
            <dd className="font-medium">
              <When>{eventWhen(event.startsAt, event.endsAt)}</When>
            </dd>
          </div>
          <div className="relative pl-8">
            <dt className="text-muted text-sm">
              <MapPin className="text-primary absolute top-0.5 left-0 size-5" aria-hidden />
              Where
            </dt>
            <dd className="font-medium break-words">
              <a
                className="hover:underline"
                href={`https://www.google.com/maps/search/?api=1&query=${event.location.lat},${event.location.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                {event.placeName}
              </a>
            </dd>
          </div>
        </dl>
        <p className="text-sm leading-relaxed whitespace-pre-line">{event.description}</p>
        <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          {by.shop ? (
            <Link href={`/s/${by.shop.slug}`} className="flex items-center gap-3">
              <Avatar
                src={by.shop.logo?.sizes.sm}
                srcSet={imageSrcSet(by.shop.logo)}
                name={by.shop.name}
                size="sm"
              />
              <span>
                <span className="text-muted block text-sm">Posted by</span>
                <span className="font-semibold">{by.shop.name}</span>
              </span>
            </Link>
          ) : (
            <p className="text-muted text-sm">
              Posted by <strong className="text-ink">{by.name}</strong>
            </p>
          )}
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
    </div>
  );
}

const STATE: Record<MyEvent['state'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft · not paid', tone: 'warning' },
  live: { label: 'Live', tone: 'success' },
  paused: { label: 'Paused by Adsapp', tone: 'danger' },
  ended: { label: 'Ended', tone: 'neutral' },
  removed: { label: 'Removed by Adsapp', tone: 'danger' },
};

/** My events (U-32): drafts to pay, live ones, and the receipts. */
export function MyEventsView({
  events,
  state,
  onRetry,
  priceLabel,
  payingId,
  onPay,
  onDelete,
  onInvoice,
}: {
  events: MyEvent[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  /** "₹99 incl. GST", or null when posting isn't on sale. */
  priceLabel: string | null;
  payingId: string | null;
  onPay: (e: MyEvent) => void;
  onDelete: (e: MyEvent) => void;
  onInvoice: (paymentId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-wrap items-center gap-3 pt-4 sm:pt-0">
        <BackButton fallback="/events" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="text-xl font-semibold sm:text-2xl">My events</h1>
          <p className="text-muted text-sm">An event goes live as soon as it is paid for.</p>
        </div>
        <Link
          href="/events/new"
          className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold text-white"
        >
          <CalendarPlus className="size-4" aria-hidden /> Post an event
        </Link>
      </div>
      {state === 'loading' ? (
        <Skeleton className="h-40" />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : events.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarDays className="size-6" aria-hidden />}
            title="No events yet"
            body="Post a fair, a concert or a sale and people nearby will see it."
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((e) => {
            const s = STATE[e.state];
            const cover = e.poster ?? e.images[0];
            return (
              <li key={e.id}>
                <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:p-[18px]">
                  <div className="bg-subtle aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-[8px]">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element -- CDN thumbnail
                      <img src={cover.sizes.sm} alt="" className="size-full object-cover" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      {e.likeCount > 0 && (
                        <span className="text-muted text-sm">{plural(e.likeCount, 'like')}</span>
                      )}
                    </div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-muted text-sm">
                      <When>{eventWhen(e.startsAt, e.endsAt)}</When> · {e.placeName}
                    </p>
                    {e.statusReason && (
                      <p className="text-danger text-sm">Reason: {e.statusReason}</p>
                    )}
                    {e.payment?.status === 'paid' && (
                      <p className="text-muted text-sm">
                        Paid {rupees(e.payment.amount)}
                        {e.payment.invoiceNumber && (
                          <>
                            {' · '}
                            <button
                              type="button"
                              className="text-primary-ink font-semibold hover:underline"
                              onClick={() => onInvoice(e.payment!.id)}
                            >
                              Invoice {e.payment.invoiceNumber}
                            </button>
                          </>
                        )}
                      </p>
                    )}
                    <div className="mt-1 flex flex-wrap gap-2">
                      {e.state === 'draft' && (
                        <Button
                          size="sm"
                          loading={payingId === e.id}
                          disabled={!priceLabel}
                          onClick={() => onPay(e)}
                        >
                          {priceLabel
                            ? `Pay ${priceLabel} and go live`
                            : 'Posting events opens soon'}
                        </Button>
                      )}
                      {e.state === 'live' && (
                        <Link
                          href={`/events/${e.id}`}
                          className="hover:bg-subtle inline-flex h-9 items-center rounded-[10px] px-3 text-sm font-semibold pointer-coarse:h-11"
                        >
                          View
                        </Link>
                      )}
                      {(e.state === 'draft' || e.state === 'live') && (
                        <Link
                          href={`/events/mine/${e.id}`}
                          className="border-line hover:bg-subtle inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-sm font-semibold pointer-coarse:h-11"
                        >
                          <Pencil className="size-4" aria-hidden /> Edit
                        </Link>
                      )}
                      {e.state !== 'removed' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<Trash2 className="size-4" />}
                          onClick={() => onDelete(e)}
                        >
                          Delete
                        </Button>
                      )}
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
