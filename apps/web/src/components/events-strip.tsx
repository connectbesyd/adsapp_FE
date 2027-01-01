'use client';

import Link from 'next/link';
import { EventPhoto } from '@/components/event-photo';
import { SeeAll } from '@/components/see-all';
import { When } from '@/components/when';
import { weekdayDate } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useEventFeed } from '@/queries/community';

const SHOWN = 8;
const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/**
 * "Events near you" as a side-scrolling row with "See all" under it (owner's design, 21 Dec 2026): the
 * cover in its own shape, a pink "Today" tag for events on today, the date in blue and the title. Nothing shows
 * when there's no location or no event nearby.
 */
export function EventsStrip() {
  const { location, radiusKm } = useBrowseLocation();
  const feed = useEventFeed(location, radiusKm, 'distance', '');
  const events = (feed.data?.pages[0]?.items ?? []).slice(0, SHOWN);
  if (!location || events.length === 0) return null;
  const today = dayKey(new Date());

  return (
    <section
      aria-labelledby="events-strip"
      className="bg-surface rounded-card flex flex-col gap-3 py-4 max-sm:-mx-3 max-sm:rounded-none sm:py-5"
    >
      <h2 id="events-strip" className="text-ink px-4 text-[17px] font-extrabold sm:px-5">
        Events near you
      </h2>
      <ul className="flex snap-x snap-mandatory scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 sm:scroll-px-5 sm:px-5">
        {events.map((e) => {
          const cover = e.poster ?? e.images[0];
          const isToday = dayKey(new Date(e.startsAt)) === today;
          return (
            <li key={e.id} className="w-min shrink-0 snap-start">
              <Link href={`/events/${e.id}`} className="group flex flex-col gap-1.5">
                <span className="relative block w-fit">
                  <EventPhoto photo={cover} shape={e.photoShape} size="row" />
                  {isToday && (
                    <span className="bg-accent-strong absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-xs font-bold text-white">
                      Today
                    </span>
                  )}
                </span>
                <span className="text-primary-ink text-[13px] font-bold">
                  <When>{weekdayDate(e.startsAt)}</When>
                </span>
                <span className="text-ink line-clamp-2 text-[15px] leading-snug font-bold wrap-anywhere group-hover:underline">
                  {e.title}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <SeeAll href="/events" what="events near you" className="-mt-2" />
    </section>
  );
}
