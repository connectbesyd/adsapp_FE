'use client';

import { cn, Sheet } from '@adsapp/ui';
import { Check, ChevronDown } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { type ListSort } from '@/queries/community';

const SORTS: { value: ListSort; label: string; hint: string }[] = [
  { value: 'popular', label: 'Popular', hint: 'Most liked events first' },
  { value: 'distance', label: 'Nearest', hint: 'Closest events first' },
  { value: 'newest', label: 'Newest', hint: 'Latest events first' },
];

/** The events page's chip row, styled like home's FeedFilterBar (19 Dec 2026). */
export function EventFilterBar({
  sort,
  onSort,
}: {
  sort: ListSort;
  onSort: (s: ListSort) => void;
}) {
  const [open, setOpen] = useState<'sort' | null>(null);
  const sortLabel = sort === 'popular' ? 'Sort by' : SORTS.find((s) => s.value === sort)!.label;
  const hasCustomSort = sort !== 'popular';

  return (
    <>
      <div
        role="toolbar"
        aria-label="Filter events"
        className="-mx-1 flex scrollbar-none gap-2 overflow-x-auto px-1 py-0.5"
      >
        <BarChip selected={hasCustomSort} onClick={() => setOpen('sort')} aria-haspopup="dialog">
          {sortLabel}
          <ChevronDown className="size-4" aria-hidden />
        </BarChip>
      </div>

      <Sheet open={open === 'sort'} onClose={() => setOpen(null)} title="Sort by" size="sm">
        <div role="radiogroup" aria-label="Sort by" className="-mx-2 flex flex-col">
          {SORTS.map((s) => {
            const on = sort === s.value;
            return (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onSort(s.value);
                  setOpen(null);
                }}
                className="rounded-control hover:bg-subtle flex min-h-14 items-center gap-3 px-2 text-left"
              >
                <span className="flex flex-1 flex-col">
                  <span
                    className={cn(
                      'text-sm',
                      on ? 'text-primary-ink font-semibold' : 'text-ink font-medium',
                    )}
                  >
                    {s.label}
                  </span>
                  <span className="text-muted text-sm">{s.hint}</span>
                </span>
                {on && <Check className="text-primary size-5" aria-hidden />}
              </button>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}

function BarChip({
  selected,
  className,
  children,
  ...rest
}: {
  selected: boolean;
  children: ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border px-3.5 text-sm font-medium whitespace-nowrap transition-colors pointer-coarse:h-11',
        selected
          ? 'border-primary bg-primary-soft text-primary-ink'
          : 'border-line bg-surface text-ink hover:bg-subtle',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
