'use client';

import { type Category } from '@adsapp/shared';
import { CategoryGlyph, cn, IconButton } from '@adsapp/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { shortCategoryName } from '@/lib/format';

/**
 * Category tabs in the white home header (23 Dec 2026): "All" first, a solid brand-blue icon on
 * a light blue tile with a short name under it. The chosen one is a filled blue tile with a
 * white icon. Tapping the chosen one again goes back to All. On laptops, arrows scroll the row:
 * mouse users can't swipe it (UX P2-3).
 */
// One width for all, so the icons are evenly spaced whatever the names' lengths ("Restaurants" just fits).
const ITEM = 'relative flex w-17 shrink-0 flex-col items-center gap-1.5 pt-2 pb-3';
const TILE = 'flex size-14 items-center justify-center rounded-2xl';

/** The strip's shape while categories load, so nothing moves. */
export function CategoryStripSkeleton() {
  return (
    <div className="flex overflow-hidden px-2.5" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className={ITEM}>
          <span className={cn(TILE, 'bg-skeleton animate-pulse')} />
          <span className="flex h-4 items-center">
            <span className="bg-skeleton h-2.5 w-12 animate-pulse rounded" />
          </span>
        </div>
      ))}
    </div>
  );
}

function Tab({
  active,
  name,
  icon,
  onClick,
}: {
  active: boolean;
  name: string;
  icon: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      // The full name for screen readers and on hover; the tab shows its first word or two.
      aria-label={name}
      title={name}
      onClick={onClick}
      className={cn(ITEM, 'group focus-visible:-outline-offset-2')}
    >
      <span
        className={cn(
          TILE,
          'transition-colors',
          active
            ? 'bg-primary text-white'
            : 'bg-primary-soft text-primary-ink group-hover:bg-primary-soft-hover',
        )}
      >
        <CategoryGlyph icon={icon} />
      </span>
      <span
        className={cn(
          'max-w-full truncate text-xs leading-4',
          active ? 'text-primary-ink font-bold' : 'text-ink font-medium',
        )}
      >
        {shortCategoryName(name)}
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
        className={cn('flex scrollbar-none overflow-x-auto px-2.5', !edges.end && 'scroll-fade')}
        role="group"
        aria-label="Categories"
      >
        <Tab active={!selected} name="All" icon="all" onClick={() => onSelect(null)} />
        {categories.map((c) => {
          const active = c.slug === selected;
          return (
            <Tab
              key={c.id}
              active={active}
              name={c.name}
              icon={c.icon}
              onClick={() => onSelect(active ? null : c.slug)}
            />
          );
        })}
      </div>
      {!edges.start && (
        <IconButton
          label="Previous categories"
          size="sm"
          onClick={() => scroll(-1)}
          className="shadow-pop absolute top-9 left-2 hidden -translate-y-1/2 md:flex"
        >
          <ChevronLeft className="size-5" />
        </IconButton>
      )}
      {!edges.end && (
        <IconButton
          label="More categories"
          size="sm"
          onClick={() => scroll(1)}
          className="shadow-pop absolute top-9 right-2 hidden -translate-y-1/2 md:flex"
        >
          <ChevronRight className="size-5" />
        </IconButton>
      )}
    </div>
  );
}
