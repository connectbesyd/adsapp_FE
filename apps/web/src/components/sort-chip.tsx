'use client';

import { Chip, cn, Sheet } from '@adsapp/ui';
import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export interface SortOption<T extends string> {
  value: T;
  label: string;
  hint: string;
}

/** The "Sort by ▾" filter button and its sheet, the same on Home, Events and Videos. */
export function SortChip<T extends string>({
  options,
  value,
  usual,
  onChange,
  className,
}: {
  options: SortOption<T>[];
  value: T;
  /**
   * The order the page opens with: the button then says "Sort by", and turns blue for another one.
   * Without it the button always names the order and stays white.
   */
  usual?: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Chip
        selected={usual !== undefined && value !== usual}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={className}
      >
        {value === usual ? 'Sort by' : options.find((o) => o.value === value)!.label}
        <ChevronDown className="size-4" aria-hidden />
      </Chip>
      <Sheet open={open} onClose={() => setOpen(false)} title="Sort by" size="sm">
        <div role="radiogroup" aria-label="Sort by" className="-mx-2 flex flex-col">
          {options.map((o) => {
            const on = value === o.value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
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
                    {o.label}
                  </span>
                  <span className="text-muted text-sm">{o.hint}</span>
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
