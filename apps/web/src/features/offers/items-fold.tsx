'use client';

import { cn } from '@adsapp/ui';
import { ChevronDown } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

/**
 * The "Items" part of the offer and coupon forms, folded behind an arrow (22 Dec 2026): a shop
 * can have many items, so the list starts closed and the header says how many are ticked. The
 * list stays in the page while closed (only hidden), so the ticks are kept and still sent.
 */
export function ItemsFold({
  heading,
  note,
  chosen,
  children,
}: {
  /** "4 · Items  Optional": shown in the header button. */
  heading: ReactNode;
  /** Under the heading when nothing is ticked: "Leave empty for the whole bill". */
  note: string;
  /** How many items are ticked. */
  chosen: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="rounded-control hover:bg-subtle/60 -m-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 p-2 text-left transition-colors"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-ink flex items-center gap-2 text-[17px] font-extrabold">
              {heading}
            </span>
            <span
              className={cn('text-xs', chosen ? 'text-primary-ink font-semibold' : 'text-muted')}
            >
              {chosen ? `${chosen} ${chosen === 1 ? 'item' : 'items'} chosen` : note}
            </span>
          </span>
          <span className="bg-canvas text-ink flex size-9 shrink-0 items-center justify-center rounded-full">
            <ChevronDown
              className={cn('size-5 transition-transform', open && 'rotate-180')}
              aria-hidden
            />
            <span className="sr-only">{open ? 'Hide items' : 'Show items'}</span>
          </span>
        </button>
      </h2>
      <div id={id} hidden={!open}>
        {children}
      </div>
    </>
  );
}
