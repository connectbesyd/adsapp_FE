'use client';

import { type EventCard as EventCardData, type MyEvent, imageSrcSet } from '@adsapp/shared';
import {
  Avatar,
  Badge,
  type BadgeTone,
  Button,
  Card,
  cn,
  EmptyState,
  ErrorState,
  SearchInput,
  Skeleton,
} from '@adsapp/ui';
import { ChartNoAxesColumn, Pencil, Trash2 } from 'lucide-react';
import { CalendarDays, CalendarPlus, MapPin } from '@/components/solid-icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  PLAIN_ON_PHONE,
  POST_ACTIONS,
  POST_CARD,
  POST_LIST,
  POST_PHOTO,
  POST_ROW,
} from '@/components/feed-post';
import { CorrectedSearch } from '@/components/corrected-search';
import { LikeButton } from '@/components/like-button';
import { PhotoFrame } from '@/components/photo-frame';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { LocationPrompt } from '@/features/location/location-prompt';
import { HEADER_ADD, PageHeader } from '@/components/page-header';
import { dateTime, distance, haversine, plural, rupees } from '@/lib/format';
import { useCanBuy } from '@/lib/native';
import { type ListSort } from '@/queries/community';
import { useLike } from '@/queries/actions';
import { EventFilterBar } from './event-filter-bar';
import { PostMenu } from '@/components/post-menu';

export function photosOf(e: { images: EventCardData['images']; poster: EventCardData['poster'] }) {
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
  const router = useRouter();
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
            <When>{dateTime(event.startsAt)}</When>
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
            shape={event.photoShape}
            alt={event.title}
            // A tap opens the event page (19 Dec 2026, was a full-screen photo); a double tap likes it.
            onTap={() => router.push(href)}
            onDoubleTap={like.like}
            className={POST_PHOTO}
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
  correctedTo,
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
  /** The spelling searched for, when nothing matched `q` itself. */
  correctedTo?: string;
}) {
  const canBuy = useCanBuy();
  if (!origin && status !== 'loading') return <LocationPrompt />;
  return (
    // The owner's inner-page design (21 Dec 2026): header with search and chips in one white
    // block, then the posts edge to edge with a small grey gap, rounded cards from `sm` up.
    <div className="flex flex-col gap-2 sm:gap-4">
      <PageHeader
        title="Events near you"
        actions={
          <>
            {/* Wider screens only; on phones these sit next to Sort by (event-filter-bar.tsx). */}
            <Link
              href="/events/mine"
              className="rounded-control border-line hover:bg-subtle hidden h-11 items-center justify-center border px-4 text-sm font-semibold sm:inline-flex"
            >
              My events
            </Link>
            {canBuy && (
              <Link
                href="/events/new"
                className="rounded-control bg-primary hover:bg-primary-hover hidden h-11 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-white sm:inline-flex"
              >
                <CalendarPlus className="size-4" aria-hidden /> Post an event
              </Link>
            )}
          </>
        }
        below={
          <>
            <SearchInput
              aria-label="Search events"
              enterKeyHint="search"
              placeholder="Search events or places"
              value={q}
              onChange={(e) => onQ(e.target.value)}
              onClear={() => onQ('')}
              maxLength={60}
            />
            <EventFilterBar sort={sort} onSort={onSort} />
          </>
        }
      />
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
            body={`Try a bigger radius from the location menu on the Home page${canBuy ? ', or post your own event' : ''}.`}
            action={
              canBuy && (
                <Link href="/events/new" className="text-primary-ink font-semibold hover:underline">
                  Post an event
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <>
          {q.trim().length >= 2 && <CorrectedSearch to={correctedTo} />}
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
        </>
      )}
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

/**
 * My events (U-32): drafts to pay, live ones, and the receipts. The phone apps can't take the
 * payment (`useCanBuy`), so a draft can only be deleted there.
 */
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
  const canBuy = useCanBuy();
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="My events"
        back={{ href: '/events', label: 'Back' }}
        actions={
          canBuy && (
            <Link href="/events/new" className={HEADER_ADD}>
              <CalendarPlus className="size-4" aria-hidden />
              <span className="sm:hidden">Add post</span>
              <span className="max-sm:hidden">Post an event</span>
            </Link>
          )
        }
      />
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
            body={
              canBuy
                ? 'Post a fair, a concert or a sale and people nearby will see it.'
                : 'Events you post show here.'
            }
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
                      <Badge tone={s.tone}>
                        {e.state === 'draft' && !canBuy ? 'Draft' : s.label}
                      </Badge>
                      {e.likeCount > 0 && (
                        <span className="text-muted text-sm">{plural(e.likeCount, 'like')}</span>
                      )}
                      {e.goingCount > 0 && (
                        <span className="text-muted text-sm">
                          {e.goingCount.toLocaleString('en-IN')} going
                        </span>
                      )}
                    </div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-muted text-sm">
                      <When>{dateTime(e.startsAt)}</When> · {e.placeName}
                    </p>
                    <p className="text-muted text-sm">
                      {e.state === 'draft' ? (
                        canBuy ? (
                          `Shows for ${plural(e.showDays, 'day')} once paid`
                        ) : (
                          'Not posted yet'
                        )
                      ) : e.state === 'removed' ? null : (
                        <When>
                          {`${e.state === 'ended' ? 'Showed' : 'Shows'} until ${dateTime(e.endsAt)}`}
                        </When>
                      )}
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
                      {canBuy && e.state === 'draft' && (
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
                      {e.wentLiveAt && (
                        <Link
                          href={`/events/mine/${e.id}/insights`}
                          className="border-line hover:bg-subtle inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-sm font-semibold pointer-coarse:h-11"
                        >
                          <ChartNoAxesColumn className="size-4" aria-hidden /> Insights
                        </Link>
                      )}
                      {((canBuy && e.state === 'draft') || e.state === 'live') && (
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
