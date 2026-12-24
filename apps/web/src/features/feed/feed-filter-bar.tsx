'use client';

import { Button, cn, Segmented, Sheet } from '@adsapp/ui';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { Clock3 } from '@/components/solid-icons';
import { type DiscountType } from '@adsapp/shared';
import { type ReactNode, useState } from 'react';
import { type FeedFilters, type FeedSort, type FeedType } from './feed-filters';

const SORTS: { value: FeedSort; label: string; hint: string }[] = [
  { value: 'popular', label: 'Popular', hint: 'Most liked nearby posts first' },
  { value: 'distance', label: 'Nearest', hint: 'Closest shops first' },
  { value: 'newest', label: 'Newest', hint: 'Latest posts first' },
];

const TYPES: { value: FeedType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'offers', label: 'Offers' },
  { value: 'coupons', label: 'Coupons' },
];

/** Offer types (14 Dec 2026): one at a time; the server filters the feed. */
const OFFER_TYPES: { value: DiscountType; label: string }[] = [
  { value: 'percent', label: '% off' },
  { value: 'flat', label: '₹ off' },
  { value: 'buy_x_get_y', label: 'Buy X get Y' },
  { value: 'free_item', label: 'Free item' },
];

type Patch = (patch: Partial<FeedFilters>) => void;

/**
 * One scrollable row of white pill chips over the feed, like a food app's filter row (16 Dec
 * 2026, owner's screenshot): "Filters" (sliders icon, every option in a sheet, ▾), "Sort by ▾",
 * then plain one-tap Offers / Coupons / Open now.
 */
export function FeedFilterBar({ filters, onChange }: { filters: FeedFilters; onChange: Patch }) {
  const [open, setOpen] = useState<'filter' | 'sort' | null>(null);
  const active =
    Number(filters.type !== 'all') +
    Number(filters.openNow) +
    Number(filters.sort !== 'popular') +
    Number(filters.discountType !== null);
  const sortLabel =
    filters.sort === 'popular' ? 'Sort by' : SORTS.find((s) => s.value === filters.sort)!.label;
  const toggleType = (type: FeedType) => onChange({ type: filters.type === type ? 'all' : type });

  return (
    <>
      <div
        role="toolbar"
        aria-label="Filter offers"
        className="-mx-1 flex scrollbar-none gap-2 overflow-x-auto px-1 py-0.5"
      >
        <BarChip selected={active > 0} onClick={() => setOpen('filter')} aria-haspopup="dialog">
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters
          {active > 0 && (
            <span className="bg-primary flex size-5 items-center justify-center rounded-full text-[11px] font-bold text-white">
              {active}
            </span>
          )}
          <ChevronDown className="size-4" aria-hidden />
        </BarChip>
        <BarChip
          selected={filters.sort !== 'popular'}
          onClick={() => setOpen('sort')}
          aria-haspopup="dialog"
        >
          {sortLabel}
          <ChevronDown className="size-4" aria-hidden />
        </BarChip>
        <BarChip selected={filters.type === 'offers'} pressed onClick={() => toggleType('offers')}>
          Offers
        </BarChip>
        <BarChip
          selected={filters.type === 'coupons'}
          pressed
          onClick={() => toggleType('coupons')}
        >
          Coupons
        </BarChip>
        <BarChip
          selected={filters.openNow}
          pressed
          onClick={() => onChange({ openNow: !filters.openNow })}
        >
          Open now
        </BarChip>
      </div>

      <Sheet open={open === 'sort'} onClose={() => setOpen(null)} title="Sort by" size="sm">
        <div role="radiogroup" aria-label="Sort by" className="-mx-2 flex flex-col">
          {SORTS.map((s) => {
            const on = filters.sort === s.value;
            return (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onChange({ sort: s.value });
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

      <Sheet
        open={open === 'filter'}
        onClose={() => setOpen(null)}
        title="Filters"
        size="sm"
        footer={
          <div className="flex w-full gap-3">
            <Button
              variant="outline"
              className="flex-1"
              disabled={active === 0}
              onClick={() =>
                onChange({ type: 'all', openNow: false, sort: 'popular', discountType: null })
              }
            >
              Clear all
            </Button>
            <Button className="flex-1" onClick={() => setOpen(null)}>
              Done
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          <Group title="Show">
            <Segmented<FeedType>
              label="Show"
              value={filters.type}
              onChange={(type) => onChange({ type })}
              options={TYPES}
            />
          </Group>
          <Group title="Offer type">
            <div className="flex flex-wrap gap-2">
              {OFFER_TYPES.map((t) => (
                <BarChip
                  key={t.value}
                  selected={filters.discountType === t.value}
                  pressed
                  onClick={() =>
                    onChange({ discountType: filters.discountType === t.value ? null : t.value })
                  }
                >
                  {t.label}
                </BarChip>
              ))}
            </div>
          </Group>
          <Group title="Sort by">
            <Segmented<FeedSort>
              label="Sort by"
              value={filters.sort}
              onChange={(sort) => onChange({ sort })}
              options={SORTS.map(({ value, label }) => ({ value, label }))}
            />
          </Group>
          <Group title="Shop timing">
            <BarChip
              selected={filters.openNow}
              pressed
              onClick={() => onChange({ openNow: !filters.openNow })}
            >
              <Clock3 className="text-success size-4" aria-hidden />
              Open now
            </BarChip>
          </Group>
        </div>
      </Sheet>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-2">
      <h3 className="text-muted text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function BarChip({
  selected,
  pressed,
  className,
  children,
  ...rest
}: {
  selected: boolean;
  /** A toggle (aria-pressed); without it the chip opens a sheet. */
  pressed?: boolean;
  children: ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  return (
    <button
      type="button"
      aria-pressed={pressed ? selected : undefined}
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
