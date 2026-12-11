'use client';

import { type Category } from '@adsapp/shared';
import { Card, cn, IconButton } from '@adsapp/ui';
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CategoryIcon } from '@/components/category-icon';

/**
 * Round category icons from the prototype. With one selected, an "All" item
 * comes first to clear it (tapping the selected one again still works). On
 * laptops, arrows scroll the row: mouse users can't swipe it (UX P2-3).
 */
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
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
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
    <Card className="relative px-2 py-4 sm:px-3">
      <div
        ref={row}
        onScroll={measure}
        className={cn('scrollbar-none flex gap-1 overflow-x-auto px-1', !edges.end && 'scroll-fade')}
        role="group"
        aria-label="Categories"
      >
        {selected && (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="flex w-[92px] shrink-0 flex-col items-center gap-2 rounded-control px-1 py-1.5 hover:bg-subtle"
          >
            <span className="flex size-[72px] items-center justify-center rounded-full bg-canvas sm:size-[80px]">
              <LayoutGrid className="size-8 text-muted" aria-hidden />
            </span>
            <span className="text-center text-[13px] leading-tight text-ink">All</span>
          </button>
        )}
        {categories.map((c) => {
          const active = c.slug === selected;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : c.slug)}
              className="flex w-[92px] shrink-0 flex-col items-center gap-2 rounded-control px-1 py-1.5 hover:bg-subtle"
            >
              <CategoryIcon
                icon={c.icon}
                slug={c.slug}
                className={cn(
                  'size-[72px] ring-offset-2 transition-shadow sm:size-[80px]',
                  active && 'ring-2 ring-primary',
                )}
                iconClassName="size-8"
              />
              <span className={cn('line-clamp-2 text-center text-[13px] leading-tight', active ? 'font-semibold text-primary-ink' : 'text-ink')}>
                {c.name}
              </span>
            </button>
          );
        })}
      </div>
      {!edges.start && (
        <IconButton label="Previous categories" size="sm" onClick={() => scroll(-1)} className="absolute top-1/2 left-1 hidden -translate-y-1/2 shadow-pop md:flex">
          <ChevronLeft className="size-5" />
        </IconButton>
      )}
      {!edges.end && (
        <IconButton label="More categories" size="sm" onClick={() => scroll(1)} className="absolute top-1/2 right-1 hidden -translate-y-1/2 shadow-pop md:flex">
          <ChevronRight className="size-5" />
        </IconButton>
      )}
    </Card>
  );
}
