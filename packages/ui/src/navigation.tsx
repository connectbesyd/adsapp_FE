'use client';

import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { cn } from './cn';

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
}

/** Underlined tabs (feed type, wallet status, order lists). */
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
  /** 2 or 3 short tabs share the whole width, with a pink bar under the open one (shop page). */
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
        'flex border-b border-line',
        !fill && 'scrollbar-none gap-1 overflow-x-auto',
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
              'relative inline-flex items-center gap-2 text-sm font-semibold transition-colors',
              fill ? 'h-12 min-w-0 flex-1 justify-center px-1' : 'h-11 shrink-0 px-3',
              // primary-ink, not primary: #3862fd on the dark surface is only 3.5:1.
              selected ? (fill ? 'text-ink' : 'text-primary-ink') : 'text-muted hover:text-ink',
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
            {selected && (
              <span
                className={cn(
                  'absolute -bottom-px',
                  fill ? 'inset-x-0 h-[3px] bg-accent-strong' : 'inset-x-2 h-0.5 rounded-full bg-primary',
                )}
              />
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
              'inline-flex flex-1 cursor-pointer items-center justify-center rounded-[11px] font-bold whitespace-nowrap transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/40',
              size === 'md' ? 'h-10 pointer-coarse:h-11 min-w-11 px-4 text-sm' : 'h-8 pointer-coarse:h-10 min-w-9 px-2.5 text-xs',
              checked
                ? tone === 'dark'
                  ? 'bg-ink text-surface shadow-sm'
                  : 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink',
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
 * Chip, 36 tall and fully round (form kit).
 *   tone="filter" (default): filters on a list, dark when on ("Open now", categories).
 *   tone="choice": choices inside a form, blue when picked ("Food", "Travel").
 */
export function Chip({
  selected,
  onClick,
  children,
  icon,
  className,
  tone = 'filter',
  disabled,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  tone?: 'filter' | 'choice';
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex h-9 pointer-coarse:h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        selected
          ? tone === 'choice'
            ? 'border-primary bg-primary-soft text-primary-ink'
            : 'border-ink bg-ink text-surface'
          : 'border-field bg-surface text-ink hover:bg-subtle',
        className,
      )}
    >
      {icon}
      {children}
    </button>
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
