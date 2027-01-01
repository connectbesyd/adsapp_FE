'use client';

import { cn, todayIso } from '@adsapp/ui';
import { useEffect, useRef } from 'react';
import { dayLabel } from './customer-views';

const weekday = (d: string) =>
  new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    weekday: 'short',
    timeZone: 'Asia/Kolkata',
  });

/**
 * The day tiles ("Today 28", "Tue 29"), blue when picked: seven to a row, scrolling sideways on
 * phones. One look for the customer's Book a token page and the shop's token board.
 */
export function DayStrip({
  days,
  value,
  onChange,
  className,
}: {
  /** India calendar dates; `muted` = nothing to book that day. */
  days: { date: string; muted?: boolean }[];
  value: string | null;
  onChange: (date: string) => void;
  /** On phones the row runs to the edges of the page; inside a card, pass the card's padding. */
  className?: string;
}) {
  const strip = useRef<HTMLDivElement>(null);
  // Phones: the tiles scroll sideways, so bring the picked one into view.
  useEffect(() => {
    const row = strip.current;
    const tile = row?.querySelector<HTMLElement>('[aria-checked=true]');
    if (!row || !tile) return;
    const s = row.getBoundingClientRect();
    const t = tile.getBoundingClientRect();
    if (t.left < s.left + 12) row.scrollLeft -= s.left + 12 - t.left;
    else if (t.right > s.right - 12) row.scrollLeft += t.right - (s.right - 12);
  }, [value]);
  return (
    <div
      ref={strip}
      role="radiogroup"
      aria-label="Day"
      className={cn(
        '-mx-3 flex scrollbar-none gap-2 overflow-x-auto px-3',
        className,
        'sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0',
      )}
    >
      {days.map((d) => {
        const on = d.date === value;
        return (
          <button
            key={d.date}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={dayLabel(d.date)}
            onClick={() => onChange(d.date)}
            className={cn(
              'rounded-card flex h-16 min-w-16 shrink-0 flex-col items-center justify-center border transition-colors',
              on
                ? 'border-primary bg-primary text-white'
                : 'border-line bg-surface hover:bg-subtle',
              d.muted && !on && 'text-muted',
            )}
          >
            <span className={cn('text-xs font-medium', !on && 'text-muted')}>
              {d.date === todayIso() ? 'Today' : weekday(d.date)}
            </span>
            <span className="text-xl leading-tight font-bold">{Number(d.date.slice(8))}</span>
          </button>
        );
      })}
    </div>
  );
}
