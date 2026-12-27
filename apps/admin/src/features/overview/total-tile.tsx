'use client';

import { type InsightMetric } from '@adsapp/shared';
import { dateLabel, shortDate } from '@adsapp/ui';
import { type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { type AppIcon } from '@/components/icons';
import { HeroTile } from '@/components/tiles';

type Series = InsightMetric['series'];

/** The total at the end of each day: today's total, less what each later day added. */
export function runningTotal(total: number, added: Series): Series {
  let left = total;
  return [...added]
    .reverse()
    .map((day) => {
      const point = { date: day.date, value: Math.max(0, left) };
      left -= day.value;
      return point;
    })
    .reverse();
}

/** Room above the line for its dot, as a part of the graph's height. */
const TOP = 8;

/** The line in a 100 × 100 box, from 0 at the bottom, so its height is the real size of the total. */
function place(points: Series) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return points.map((p, i) => ({
    ...p,
    x: points.length > 1 ? (100 * i) / (points.length - 1) : 100,
    y: 100 - ((100 - TOP) * p.value) / max,
  }));
}

/**
 * One total of the overview's blue card with how it grew over the last days (27 Dec 2026).
 * Drawn as plain SVG, so it doesn't wait for the chart library. Moving over the tile shows a
 * day's total; every daily number is also in the table under "Trends".
 */
export function TotalTile({
  label,
  total,
  added,
  format,
  sub,
  icon,
  href,
}: {
  label: string;
  /** Undefined: the API is older than the panel and doesn't send it yet. */
  total: number | undefined;
  /** What each day added. Undefined: still loading. Null: not there, so no graph. */
  added: InsightMetric | null | undefined;
  format: (n: number) => string;
  sub?: ReactNode;
  icon: AppIcon;
  href: string;
}) {
  const plot = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const points = total !== undefined && added ? place(runningTotal(total, added.series)) : null;
  const last = points?.at(-1);
  const day = points && hovered !== null ? points[hovered] : undefined;
  const dot = day ?? last;

  // On the tile, not the graph: the tile's link lies over all of it.
  function onPointerMove(e: PointerEvent) {
    const box = plot.current?.getBoundingClientRect();
    if (!points || !box?.width) return;
    const at = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setHovered(Math.round(at * (points.length - 1)));
  }

  return (
    <HeroTile
      label={label}
      value={total === undefined ? '–' : format(total)}
      note={points && added && (added.total > 0 ? `+${format(added.total)} in ${points.length} days` : `No change in ${points.length} days`)}
      sub={sub}
      icon={icon}
      href={href}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setHovered(null)}
    >
      {total !== undefined && added === undefined && <div className="mt-auto h-[92px] sm:h-[116px]" aria-hidden />}
      {points && dot && (
        <div className="mt-auto flex flex-col gap-1 pt-3">
          <div
            ref={plot}
            role="img"
            aria-label={`${label} per day: ${format(points[0]!.value)} on ${dateLabel(points[0]!.date)}, ${format(last!.value)} today`}
            className="relative h-15 sm:h-21"
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
              <polygon points={`0,100 ${points.map((p) => `${p.x},${p.y}`).join(' ')} 100,100`} className="fill-white/15" />
              <line x1="0" y1="100" x2="100" y2="100" className="stroke-white/30" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} className="fill-none stroke-white" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            {day && <span className="absolute inset-y-0 w-px -translate-x-1/2 bg-white/60" style={{ left: `${day.x}%` }} aria-hidden />}
            <span className="absolute size-2.5 -translate-1/2 rounded-full bg-white ring-2 ring-[#3d62f5]" style={{ left: `${dot.x}%`, top: `${dot.y}%` }} aria-hidden />
            {day && (
              // Slides from its left to its right edge across the graph, so it never leaves the tile.
              <span
                className="text-ink bg-surface shadow-pop pointer-events-none absolute bottom-full z-10 mb-1 rounded-[8px] px-2.5 py-1.5 text-xs whitespace-nowrap"
                style={{ left: `${day.x}%`, transform: `translateX(-${day.x}%)` }}
              >
                <b className="tabular-nums">{format(day.value)}</b> <span className="text-muted">{day === last ? 'today so far' : dateLabel(day.date)}</span>
              </span>
            )}
          </div>
          <div className="flex justify-between text-[11px] leading-4 text-white/80" aria-hidden>
            <span>{shortDate(points[0]!.date)}</span>
            <span>Today</span>
          </div>
        </div>
      )}
    </HeroTile>
  );
}
