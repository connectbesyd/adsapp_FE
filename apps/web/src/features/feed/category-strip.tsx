'use client';

import { type Category } from '@adsapp/shared';
import { Card, cn } from '@adsapp/ui';
import { CategoryIcon } from '@/components/category-icon';

/** Round category icons from the prototype; tap again to clear (U-07). */
export function CategoryStrip({
  categories,
  selected,
  onSelect,
}: {
  categories: Category[];
  selected: string | null;
  onSelect: (slug: string | null) => void;
}) {
  if (categories.length === 0) return null;
  return (
    <Card className="px-2 py-4 sm:px-3">
      <div className="scrollbar-none flex gap-1 overflow-x-auto px-1" role="group" aria-label="Categories">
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
    </Card>
  );
}
