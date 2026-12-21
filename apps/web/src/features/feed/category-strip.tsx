'use client';

import { type Category } from '@adsapp/shared';
import { cn, IconButton } from '@adsapp/ui';
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { CategoryIcon } from '@/components/category-icon';

/**
 * Round category pictures in a row, like a food app's category tabs (16 Dec 2026, owner's
 * screenshot): "All" always first, a one-line name under each picture. The selected one gets
 * a Hot Pink ring round its circle, with a small gap, and a pink name (owner, 21 Dec 2026; was a
 * pink bar under it). Tapping the selected one again goes back to All. On laptops, arrows scroll the row:
 * mouse users can't swipe it (UX P2-3).
 */
const ITEM =
  'relative flex w-[78px] shrink-0 flex-col items-center gap-1.5 px-0.5 pt-1 pb-2 sm:w-[86px]';
/** Room round each circle for the selected ring: a 2 px ring and a 3 px gap, kept on every tab so nothing moves. */
const RING = 'block rounded-full border-2 p-[3px] transition-colors duration-150';
const CIRCLE = 'size-16 sm:size-[72px]';

/** The strip's shape while categories load: same circles and label line, so nothing moves. */
export function CategoryStripSkeleton() {
  return (
    <div className="-mx-1 flex gap-1 overflow-hidden px-1" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className={ITEM}>
          <span className={cn(RING, 'border-transparent')}>
            <span className={cn('bg-skeleton block animate-pulse rounded-full', CIRCLE)} />
          </span>
          <span className="flex h-4 w-full items-center justify-center">
            <span className="bg-skeleton h-2.5 w-3/5 animate-pulse rounded" />
          </span>
        </div>
      ))}
    </div>
  );
}

/** One tab: picture and name; the pink ring and name when selected. */
function Tab({
  active,
  label,
  onClick,
  picture,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  picture: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn(ITEM, 'group')}>
      <span
        className={cn(
          RING,
          'transition-[border-color,transform] group-hover:scale-105 group-active:scale-95 motion-reduce:transition-none',
          active ? 'border-accent' : 'border-transparent',
        )}
      >
        {picture}
      </span>
      <span
        className={cn(
          'w-full truncate text-center text-[13px] leading-4',
          active ? 'text-accent-ink font-semibold' : 'text-muted group-hover:text-ink font-medium',
        )}
      >
        {label}
      </span>
    </button>
  );
}

export function CategoryStrip({
  categories,
  selected,
  onSelect,
}: {
  categories: Category[];
  selected: string | null;
  onSelect: (slug: string | null) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  function measure() {
    const el = row.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [categories.length, selected]);

  function scroll(dir: -1 | 1) {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  }

  if (categories.length === 0) return null;
  return (
    <div className="relative">
      <div
        ref={row}
        onScroll={measure}
        className={cn(
          '-mx-1 flex scrollbar-none gap-1 overflow-x-auto px-1',
          !edges.end && 'scroll-fade',
        )}
        role="group"
        aria-label="Categories"
      >
        <Tab
          active={!selected}
          label="All"
          onClick={() => onSelect(null)}
          picture={
            <span className={cn('bg-canvas flex items-center justify-center rounded-full', CIRCLE)}>
              <LayoutGrid className="text-ink size-7" aria-hidden />
            </span>
          }
        />
        {categories.map((c) => {
          const active = c.slug === selected;
          return (
            <Tab
              key={c.id}
              active={active}
              label={c.name}
              onClick={() => onSelect(active ? null : c.slug)}
              picture={
                <CategoryIcon
                  icon={c.icon}
                  slug={c.slug}
                  className={CIRCLE}
                  iconClassName="size-7"
                />
              }
            />
          );
        })}
      </div>
      {!edges.start && (
        <IconButton
          label="Previous categories"
          size="sm"
          onClick={() => scroll(-1)}
          className="shadow-pop absolute top-[45px] left-0 hidden -translate-y-1/2 md:flex"
        >
          <ChevronLeft className="size-5" />
        </IconButton>
      )}
      {!edges.end && (
        <IconButton
          label="More categories"
          size="sm"
          onClick={() => scroll(1)}
          className="shadow-pop absolute top-[45px] right-0 hidden -translate-y-1/2 md:flex"
        >
          <ChevronRight className="size-5" />
        </IconButton>
      )}
    </div>
  );
}
