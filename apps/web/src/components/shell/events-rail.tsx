'use client';

import { Card } from '@adsapp/ui';
import { CalendarDays, MapPin } from '@/components/solid-icons';
import Link from 'next/link';
import { When } from '@/components/when';
import { weekdayDate } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useEventFeed } from '@/queries/community';

const SHOWN = 4;

/** "Sat, 21 Nov – Sun, 22 Nov", or one date for a one-day event. */
function eventDays(startsAt: string, endsAt: string): string {
  const start = weekdayDate(startsAt);
  const end = weekdayDate(endsAt);
  return start === end ? start : `${start} – ${end}`;
}

/** Right column on laptops: the nearest live events (GET /browse/events, sort=distance). */
export function EventsRail() {
  const { location, radiusKm } = useBrowseLocation();
  const feed = useEventFeed(location, radiusKm, 'distance', '');
  const events = (feed.data?.pages[0]?.items ?? []).slice(0, SHOWN);

  // No location or no events nearby: no card.
  if (!location || events.length === 0) return null;
  return (
    <Card className="p-[18px]">
      <h2 className="mb-3 text-base font-semibold">Events near you</h2>
      <ul className="flex flex-col gap-3">
        {events.map((event) => {
          const cover = event.poster ?? event.images[0];
          return (
            <li key={event.id}>
              <Link href={`/events/${event.id}`} className="group rounded-control flex gap-3">
                <span className="bg-subtle aspect-[3/4] w-[72px] shrink-0 overflow-hidden rounded-[8px]">
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- CDN thumbnail
                    <img
                      src={cover.sizes.sm}
                      alt=""
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
                  <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
                    {event.title}
                  </span>
                  <span className="text-muted flex items-center gap-1.5 text-xs">
                    <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                    <When>{eventDays(event.startsAt, event.endsAt)}</When>
                  </span>
                  <span className="text-muted flex items-center gap-1.5 text-xs">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{event.placeName}</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href="/events"
        className="bg-primary-soft text-primary-ink hover:bg-primary-soft-hover rounded-control mt-4 flex min-h-12 items-center justify-center font-semibold"
      >
        Discover more
      </Link>
    </Card>
  );
}
