'use client';

import {
  indiaClock,
  type PublicShop,
  type ShopTimings,
  WEEKDAYS,
  type Weekday,
} from '@adsapp/shared';
import { Button, Card, cn } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Bell } from '@/components/solid-icons';
import { haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useNowMinute } from '@/lib/use-now';
import { useOpenReminder } from '@/queries/actions';
import { DAY_NAMES, dayPeriods, groupDays, type HoursNow, hoursNow, hoursOn } from './hours';

const BAND: Record<HoursNow['state'], string> = {
  open: 'bg-hours-open text-hours-ink',
  closing: 'bg-hours-closing text-hours-ink',
  closed: 'bg-hours-closed text-white',
};

/**
 * Opening hours (owner's design, 27 Dec 2026): a coloured band saying how long the shop is still
 * open, or when it opens, with the sun or moon on its way across the day; the week's hours below.
 * Tapping a day shows that day in the band instead.
 */
export function HoursCard({ shop, className }: { shop: PublicShop; className?: string }) {
  const { location } = useBrowseLocation();
  const at = useNowMinute();
  const [picked, setPicked] = useState<Weekday | null>(null);

  if (!shop.timings)
    return (
      <Card className={cn('flex flex-col gap-3 p-[18px]', className)}>
        <h2 className="text-base font-semibold">Opening hours</h2>
        <p className="text-muted text-sm">The shop hasn&apos;t added its hours yet.</p>
      </Card>
    );

  const distanceM = location && shop.location ? haversine(location, shop.location) : null;
  const now = at === null ? null : hoursNow(shop.timings, new Date(at), distanceM);
  const today = at === null ? null : indiaClock(new Date(at)).day;
  const shown = picked ?? today;
  // What the band shows. The reminder below goes by `now`, whatever day is being looked at.
  const band =
    at !== null && shown !== null && shown !== today
      ? hoursOn(shop.timings, shown, new Date(at))
      : now;
  const groups = groupDays(shop.timings);
  const everyDay = groups.length === 1 && groups[0]!.periods.length > 0 ? groups[0]! : null;

  return (
    // shrink-0: the laptop's side column is a scrolling flex column, which squashed the card and cut off its last rows.
    <Card className={cn('shrink-0 overflow-hidden', className)}>
      <h2 className="sr-only">Opening hours</h2>
      <div
        className={cn(
          'flex min-h-[196px] flex-col px-[18px] pt-4 pb-3.5',
          band ? BAND[band.state] : 'bg-skeleton',
        )}
      >
        {band && (
          <>
            <p className="text-2xl leading-tight font-bold tracking-tight text-balance">
              {band.title}
            </p>
            <p className="mt-1 text-sm font-medium">{band.line}</p>
            <DayArc now={band} />
          </>
        )}
      </div>

      <DayPicker timings={shop.timings} today={today} shown={shown} onPick={setPicked} />
      {everyDay ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-[18px] pt-2 pb-4">
          <p className="font-semibold">{everyDay.periods.join(', ')}</p>
          <p className="text-muted text-sm">Same hours every day</p>
        </div>
      ) : (
        <dl className="divide-line flex flex-col divide-y px-[18px] pb-2 text-sm">
          {groups.map((g) => (
            <div
              key={g.label}
              className={cn(
                'flex justify-between gap-4 py-2.5',
                shown !== null && g.days.includes(shown) && 'font-semibold',
              )}
            >
              <dt>
                {g.label}
                {today !== null && g.days.includes(today) && (
                  <span className="text-muted ml-0.5 font-normal"> Today</span>
                )}
              </dt>
              <dd className="flex shrink-0 flex-col text-right">
                {g.periods.length ? g.periods.map((p) => <span key={p}>{p}</span>) : 'Closed'}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {/* Closed, but it will open. The shop's owner sees it too, like any customer (27 Dec 2026). */}
      {now?.state === 'closed' && now.ends && <ReminderButton shop={shop} />}
    </Card>
  );
}

/** Monday to Sunday: tap one to see its hours. Today has a dot while another day is shown. */
function DayPicker({
  timings,
  today,
  shown,
  onPick,
}: {
  timings: ShopTimings;
  today: Weekday | null;
  shown: Weekday | null;
  onPick: (day: Weekday) => void;
}) {
  return (
    <div role="group" aria-label="Pick a day" className="flex justify-between px-3 pt-2.5">
      {WEEKDAYS.map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={d === shown}
          aria-label={`${DAY_NAMES[d]}${d === today ? ', today' : ''}: ${dayPeriods(timings, d).join(', ') || 'closed'}`}
          title={DAY_NAMES[d]}
          onClick={() => onPick(d)}
          className="group flex h-11 min-w-0 flex-1 items-center justify-center"
        >
          <span
            className={cn(
              'relative flex size-8 items-center justify-center rounded-full text-sm font-semibold transition-colors',
              d === shown
                ? 'bg-ink text-surface'
                : 'bg-canvas text-ink group-hover:bg-canvas-hover dark:bg-subtle',
            )}
          >
            {DAY_NAMES[d][0]}
            {d === today && d !== shown && (
              <span className="bg-primary absolute -bottom-1.5 size-1 rounded-full" />
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

/** "Remind me when it opens" (U-40). */
function ReminderButton({ shop }: { shop: PublicShop }) {
  const reminder = useOpenReminder(shop.id, shop.openReminder);
  return (
    <div className="px-[18px] pb-[18px]">
      <Button
        variant={reminder.on ? 'soft' : 'outline'}
        className="w-full"
        loading={reminder.busy}
        aria-pressed={reminder.on}
        leftIcon={
          reminder.on ? (
            <Check className="size-4" strokeWidth={2.5} aria-hidden />
          ) : (
            <Bell className="size-4" aria-hidden />
          )
        }
        onClick={reminder.toggle}
      >
        {reminder.on ? "We'll remind you" : 'Remind me when it opens'}
      </Button>
    </div>
  );
}

/** Stars around the moon: left %, top %, size in px. */
const STARS = [
  [22, 47, 4],
  [40, 29, 3],
  [37, 82, 3],
  [50, 61, 4],
  [58, 61, 4],
  [70, 84, 4],
  [76, 47, 3],
  [96, 11, 3],
] as const;

/**
 * The way across the sky from one end of the stretch to the other, with the sun (or the moon while
 * closed) where it is now. It moves evenly from left to right, so it stands above its time between
 * the two below: halfway through the stretch is halfway across. The line stretches with the card;
 * everything on it is placed in per cent so the sun, moon and stars stay round.
 */
function DayArc({ now }: { now: HoursNow }) {
  const x = 100 * now.progress;
  const y = 50 - Math.sqrt(Math.max(0, 50 ** 2 - (x - 50) ** 2));
  const closed = now.state === 'closed';
  const spot = { left: `${x}%`, top: `${y * 2}%` };
  const line = {
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round',
    vectorEffect: 'non-scaling-stroke',
  } as const;

  return (
    <div className="mt-auto pt-5" aria-hidden>
      <div className="relative mx-6 h-[62px]">
        <svg
          viewBox="0 0 100 50"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path
            {...line}
            d={closed ? 'M0 50A50 50 0 0 1 100 50' : `M${x} ${y}A50 50 0 0 1 100 50`}
            strokeWidth={3.5}
            strokeDasharray="0 9"
            opacity={0.75}
          />
          {!closed && <path {...line} d={`M0 50A50 50 0 0 1 ${x} ${y}`} strokeWidth={4} />}
        </svg>
        {closed && (
          <>
            {STARS.map(([left, top, size]) => (
              <span
                key={`${left}-${top}`}
                className="bg-hours-moon absolute rounded-full"
                style={{ left: `${left}%`, top: `${top}%`, width: size, height: size }}
              />
            ))}
            {/* Clears the dots and stars around the moon. */}
            <span
              className="bg-hours-closed absolute size-10 -translate-1/2 rounded-full shadow-[0_0_5px_5px_var(--color-hours-closed)]"
              style={spot}
            />
          </>
        )}
        <span className="absolute -inset-x-4 bottom-0 h-px bg-current opacity-60" />
        {closed ? (
          <svg
            viewBox="0 0 24 24"
            className="text-hours-moon absolute size-8 -translate-1/2"
            style={spot}
          >
            <path fill="currentColor" d="M10.5 1.2A11 11 0 1 0 22.8 16.2 9.6 9.6 0 0 1 10.5 1.2Z" />
          </svg>
        ) : (
          <span
            className={cn(
              'absolute size-7 -translate-1/2 rounded-full border-3 border-white ring-4 ring-white/45',
              now.state === 'closing' ? 'bg-hours-sun-low' : 'bg-hours-sun',
            )}
            style={spot}
          />
        )}
      </div>
      {/* Each time sits centred under its end of the line. */}
      <div className="mx-6 mt-4 flex h-5 justify-between text-sm font-semibold">
        {now.ends?.map((t, i) => (
          <span key={i} className="flex w-0 justify-center whitespace-nowrap">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
