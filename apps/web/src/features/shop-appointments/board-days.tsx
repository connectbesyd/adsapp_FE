'use client';

import { addDays, IconButton, todayIso } from '@adsapp/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { DayStrip } from '@/features/appointments/day-strip';

const DAY_MS = 86_400_000;

/**
 * The seven days the board shows: today and the next six, as customers see them, or the same
 * seven a whole number of weeks earlier or later when the picked day is outside them.
 */
export function boardWeek(date: string, today: string): string[] {
  const away = Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS);
  const start = addDays(today, Math.floor(away / 7) * 7);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * The token board's day picker (28 Dec 2026): the customer's day tiles, with arrows to go a week
 * back or on, since the shop also looks at past days.
 */
export function BoardDays({
  date,
  onDate,
}: {
  /** The day on the board; undefined until it loads. */
  date: string | undefined;
  onDate: (d: string) => void;
}) {
  const today = todayIso();
  const at = date ?? today;
  const root = useRef<HTMLElement>(null);

  // Phones: the tiles scroll sideways, so bring the picked one into view (a day opened by a link).
  useEffect(() => {
    const strip = root.current?.querySelector<HTMLElement>('[role=radiogroup]');
    const tile = strip?.querySelector<HTMLElement>('[aria-checked=true]');
    if (!strip || !tile) return;
    const s = strip.getBoundingClientRect();
    const t = tile.getBoundingClientRect();
    if (t.left < s.left + 12) strip.scrollLeft -= s.left + 12 - t.left;
    else if (t.right > s.right - 12) strip.scrollLeft += t.right - (s.right - 12);
  }, [date]);

  return (
    <section ref={root} aria-label="Day" className="flex flex-col gap-2">
      <div className="flex min-h-11 items-center gap-1">
        <h2 className="flex-1 text-[17px] font-extrabold">
          {new Date(`${at}T00:00:00+05:30`).toLocaleDateString('en-IN', {
            month: 'long',
            year: 'numeric',
            timeZone: 'Asia/Kolkata',
          })}
        </h2>
        {date && date !== today && (
          <button
            type="button"
            className="text-primary-ink rounded-control hover:bg-primary-soft h-11 px-3 text-sm font-semibold"
            onClick={() => onDate(today)}
          >
            Back to today
          </button>
        )}
        <IconButton
          label="Previous week"
          tone="plain"
          disabled={!date}
          onClick={() => onDate(addDays(at, -7))}
        >
          <ChevronLeft className="size-5" />
        </IconButton>
        <IconButton
          label="Next week"
          tone="plain"
          disabled={!date}
          onClick={() => onDate(addDays(at, 7))}
        >
          <ChevronRight className="size-5" />
        </IconButton>
      </div>
      <DayStrip
        days={boardWeek(at, today).map((d) => ({ date: d, muted: d < today }))}
        value={date ?? null}
        onChange={onDate}
      />
    </section>
  );
}
