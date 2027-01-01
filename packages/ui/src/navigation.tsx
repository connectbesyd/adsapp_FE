'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type ButtonHTMLAttributes, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { cn } from './cn';
import { filterChip } from './filter-chip';

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
}

/** The white pill on a grey track: `Segmented`, and `Tabs fill`. */
const PILL = 'rounded-[11px] font-bold transition-colors';
const PILL_ON = 'bg-surface text-ink shadow-sm';
const PILL_OFF = 'text-muted hover:text-ink';

/** Underlined tabs (feed type, wallet status, order lists); with `fill`, a white pill on grey. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
  label,
  fill = false,
}: {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  label: string;
  /** 2 or 3 short tabs share the whole width and look like "Scan QR / Type code" (shop page, 30 Dec 2026). */
  fill?: boolean;
}) {
  // A right-edge fade while more tabs are off-screen, so the row reads as scrollable (UX P2-7).
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', check);
      ro?.disconnect();
    };
  }, [items.length]);
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      className={cn(
        'flex gap-1',
        fill ? 'rounded-field bg-canvas p-1' : 'scrollbar-none overflow-x-auto border-b border-line',
        !fill && more && 'scroll-fade',
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative inline-flex h-11 items-center gap-2 text-sm',
              fill
                ? cn('min-w-0 flex-1 justify-center px-1', PILL, selected ? PILL_ON : PILL_OFF)
                : cn(
                    'shrink-0 px-3 font-semibold transition-colors',
                    // primary-ink, not primary: #3862fd on the dark surface is only 3.5:1.
                    selected ? 'text-primary-ink' : 'text-muted hover:text-ink',
                  ),
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs',
                  selected ? 'bg-primary-soft text-primary-ink' : 'bg-canvas text-muted',
                )}
              >
                {item.count}
              </span>
            )}
            {selected && !fill && (
              <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Pill buttons: radius, insight ranges, sort. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  className,
  size = 'md',
  tone = 'grey',
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
  /** grey: white pill on grey. dark: white box, the chosen one dark (Insights range, 21 Dec 2026). */
  tone?: 'grey' | 'dark';
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex flex-wrap gap-1 rounded-field p-1', tone === 'dark' ? 'border border-line bg-surface' : 'bg-canvas', className)}
    >
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <label
            key={String(o.value)}
            className={cn(
              PILL,
              'inline-flex flex-1 cursor-pointer items-center justify-center whitespace-nowrap has-focus-visible:ring-2 has-focus-visible:ring-primary/40',
              size === 'md' ? 'h-10 pointer-coarse:h-11 min-w-11 px-4 text-sm' : 'h-8 pointer-coarse:h-10 min-w-9 px-2.5 text-xs',
              checked
                ? tone === 'dark'
                  ? 'bg-ink text-surface shadow-sm'
                  : PILL_ON
                : PILL_OFF,
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={checked}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        );
      })}
    </div>
  );
}

/**
 * Chip.
 *   tone="filter" (default): filters on a list ("Open now", categories), see `filterChip`.
 *     With `aria-haspopup` it opens a sheet instead of switching on and off.
 *   tone="choice": choices inside a form, fully round, blue when picked ("Food", "Travel").
 */
export function Chip({
  selected,
  children,
  icon,
  className,
  tone = 'filter',
  ...rest
}: {
  selected?: boolean;
  children: ReactNode;
  icon?: ReactNode;
  tone?: 'filter' | 'choice';
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'>) {
  return (
    <button
      type="button"
      aria-pressed={rest['aria-haspopup'] ? undefined : selected}
      className={cn(
        tone === 'filter'
          ? filterChip(selected)
          : [
              'inline-flex h-9 pointer-coarse:h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
              selected ? 'border-primary bg-primary-soft text-primary-ink' : 'border-field bg-surface text-ink hover:bg-subtle',
            ],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

/**
 * The page numbers to show, never more than 7 places so the row keeps its width:
 * 1 2 3 4 5 … 12, then 1 … 5 6 7 … 12, then 1 … 8 9 10 11 12. `null` is a gap.
 */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  const run = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
  if (pages <= 7) return run(1, pages);
  if (page <= 4) return [...run(1, 5), null, pages];
  if (page >= pages - 3) return [1, null, ...run(pages - 4, pages)];
  return [1, null, page - 1, page, page + 1, null, pages];
}

/** Numbered pages under a list: 1 2 3 4, with arrows on wider screens. Nothing for a single page. */
export function Pagination({
  page,
  pages,
  onPage,
  label,
  className,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
  /** What the pages are of, e.g. "Redemption pages". */
  label: string;
  className?: string;
}) {
  if (pages <= 1) return null;
  const box = 'flex h-11 w-11 min-w-0 items-center justify-center rounded-control text-sm font-semibold tabular-nums';
  const arrow = cn(box, 'text-ink hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-40 max-sm:hidden');
  return (
    <nav aria-label={label} className={cn('flex min-w-0 justify-center gap-1', className)}>
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} className={arrow}>
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      {pageNumbers(page, pages).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} aria-hidden className={cn(box, 'text-muted')}>
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            aria-label={`Page ${n}`}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onPage(n)}
            className={cn(box, n === page ? 'bg-primary text-white' : 'text-ink hover:bg-subtle')}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} className={arrow}>
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </nav>
  );
}

/** Progress bar for the shop wizard. */
export function Progress({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-canvas"
    >
      <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** "3 of 20 live offers" meter on billing and plan prompts. */
export function UsageMeter({ used, limit, label }: { used: number; limit: number; label: string }) {
  const pct = limit > 0 ? (used / limit) * 100 : 100;
  // Using every slot is normal (warning); only going past the limit is a problem (danger). UX P1-6.
  const over = used > limit;
  const atLimit = !over && limit > 0 && used === limit;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className={cn('font-semibold tabular-nums', over ? 'text-danger' : atLimit ? 'text-warning' : 'text-muted')}>
          {used} of {limit}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
        <div
          className={cn('h-full rounded-full', over ? 'bg-danger' : atLimit ? 'bg-warning' : 'bg-primary')}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}
