import { indiaClock, type ShopTimings, WEEKDAYS, type Weekday } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { clock } from '@/lib/format';

const DAY_NAMES: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

function dayText(timings: ShopTimings, day: Weekday): string {
  if (timings.holidays.includes(day) || timings[day].length === 0) return 'Closed';
  return timings[day].map((r) => `${clock(r.open)} – ${clock(r.close)}`).join(', ');
}

/** "Today 9 AM – 9 PM" (India time). */
export function todaysHours(timings: ShopTimings | null): string {
  if (!timings) return 'Hours not added';
  return `Today ${dayText(timings, indiaClock(new Date()).day)}`;
}

/** Week table for the About tab (U-08). */
export function TimingsTable({ timings }: { timings: ShopTimings }) {
  const today = indiaClock(new Date()).day;
  return (
    <dl className="flex flex-col">
      {WEEKDAYS.map((d) => (
        <div
          key={d}
          className={cn(
            'flex justify-between gap-4 rounded-[8px] px-3 py-2 text-sm',
            d === today && 'bg-primary-soft font-semibold',
          )}
        >
          <dt>{DAY_NAMES[d]}</dt>
          <dd className={cn(dayText(timings, d) === 'Closed' && 'text-danger')}>
            {dayText(timings, d)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
