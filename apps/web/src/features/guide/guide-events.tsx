import { type EventCard } from '@adsapp/shared';
import { Img } from '@adsapp/ui';
import { When } from '@/components/when';
import { distance, haversine, weekdayDate } from '@/lib/format';

/** The closest events in the mascot's bubble, on screens without the "Events near you" column. */
export function GuideEvents({
  events,
  origin,
}: {
  events: EventCard[];
  origin: { lat: number; lng: number };
}) {
  return (
    <ul aria-label="Events near you" className="animate-fade-in flex flex-col gap-2.5">
      {events.map((event) => (
        <li key={event.id} className="flex items-center gap-3">
          <Img
            src={(event.poster ?? event.images[0])?.sizes.sm}
            loading="eager"
            className="h-16 w-12 shrink-0 rounded-[8px] object-cover"
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="line-clamp-2 text-sm leading-snug font-semibold break-words">
              {event.title}
            </span>
            <span className="text-muted text-xs">
              <When>{weekdayDate(event.startsAt)}</When> ·{' '}
              {distance(haversine(origin, event.location))} away
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
