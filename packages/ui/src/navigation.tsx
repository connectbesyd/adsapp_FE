'use client';

import { type ReactNode, useId } from 'react';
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
}: {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('scrollbar-none flex gap-1 overflow-x-auto border-b border-line', className)}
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
              'relative inline-flex h-11 shrink-0 items-center gap-2 px-3 text-[15px] font-semibold transition-colors',
              selected ? 'text-primary' : 'text-muted hover:text-ink',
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
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex flex-wrap gap-1 rounded-control bg-canvas p-1', className)}
    >
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <label
            key={String(o.value)}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center rounded-[9px] font-semibold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/40',
              size === 'md' ? 'h-9 min-w-11 px-3 text-sm' : 'h-8 min-w-9 px-2.5 text-[13px]',
              checked ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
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

/** Toggle chip for filters ("Open now", categories). */
export function Chip({
  selected,
  onClick,
  children,
  icon,
  className,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors',
        selected
          ? 'border-primary bg-primary-soft text-primary-ink'
          : 'border-line bg-surface text-ink hover:bg-subtle',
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
  const full = limit === 0 || used >= limit;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className={cn('font-semibold', full ? 'text-danger' : 'text-muted')}>
          {used} of {limit}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
        <div
          className={cn('h-full rounded-full', full ? 'bg-danger' : 'bg-primary')}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}
