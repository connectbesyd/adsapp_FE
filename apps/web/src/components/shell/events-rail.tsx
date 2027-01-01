'use client';

import { Card } from '@adsapp/ui';
import { EventPhoto } from '@/components/event-photo';
import { SeeAll } from '@/components/see-all';
import { CalendarDays, MapPin } from '@/components/solid-icons';
import Link from 'next/link';
import { When } from '@/components/when';
import { weekdayDate } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useEventFeed } from '@/queries/community';

const SHOWN = 4;

/** Right column on laptops: the nearest live events (GET /browse/events, sort=distance). */
export function EventsRail() {
  const { location, radiusKm } = useBrowseLocation();
  const feed = useEventFeed(location, radiusKm, 'distance', '');
  const events = (feed.data?.pages[0]?.items ?? []).slice(0, SHOWN);

  // No location or no events nearby: no card.
  if (!location || events.length === 0) return null;
  return (
    <Card data-guide="events-near-you" className="p-[18px]">
      <h2 className="mb-3 text-base font-semibold">Events near you</h2>
      <ul className="flex flex-col gap-3">
        {events.map((event) => {
          const cover = event.poster ?? event.images[0];
          return (
            <li key={event.id}>
              <Link href={`/events/${event.id}`} className="group rounded-control flex gap-3">
                <EventPhoto photo={cover} shape={event.photoShape} size="thumb" />
                <span className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
                  <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
                    {event.title}
                  </span>
                  <span className="text-muted flex items-center gap-1.5 text-xs">
                    <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                    <When>{weekdayDate(event.startsAt)}</When>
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
      <SeeAll href="/events" what="events near you" className="mt-1" />
    </Card>
  );
}
