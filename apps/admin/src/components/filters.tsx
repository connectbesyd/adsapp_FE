'use client';

import { Chip, cn, SearchSelect, type SearchSelectOption, type TabItem, Tabs } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { type ReactNode } from 'react';

/** The user app's filter chip (Explore shops, Events): 40 px tall, small corners, light blue when on. */
const CHIP = 'h-10 rounded-[8px] px-3.5 font-medium pointer-coarse:h-10';
const ON = 'border-primary bg-primary-soft text-primary-ink hover:bg-primary-soft';
const OFF = 'border-line';

/**
 * Search boxes, then a row of filter chips; goes in PageHeader's `below`. On phones the chips
 * scroll sideways in one line, on laptops they sit next to the search.
 */
export function FilterBar({ search, children }: { search?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:flex-wrap xl:items-center">
      {search && <div className="flex gap-2 max-sm:flex-col xl:[&>*]:w-80">{search}</div>}
      {children && (
        <div role="group" aria-label="Filters" className="flex scrollbar-none items-center gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:py-0.5 sm:flex-wrap">
          {children}
        </div>
      )}
    </div>
  );
}

/** A filter that is on or off ("Pin looks wrong"). */
export function FilterChip({ selected, onChange, children }: { selected: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <Chip selected={selected} onClick={() => onChange(!selected)} className={cn(CHIP, selected ? ON : OFF)} icon={selected ? <Check className="size-4" aria-hidden /> : undefined}>
      {children}
    </Chip>
  );
}

/** A filter with choices, opened from its chip. `any` is the first choice ("Any status"), kept as ''. */
export function FilterSelect<T extends string>({
  label,
  any,
  value,
  onChange,
  options,
  anyIcon,
  searchPlaceholder,
}: {
  label: string;
  /** Leave out when one of the options is always on ("Group by"). */
  any?: string;
  value: T | '';
  onChange: (value: T | '') => void;
  options: (Omit<SearchSelectOption, 'value'> & { value: T })[];
  anyIcon?: ReactNode;
  searchPlaceholder?: string;
}) {
  const chosen = options.find((o) => o.value === value);
  const on = any !== undefined && !!chosen;
  return (
    <SearchSelect
      aria-label={label}
      variant="chip"
      className={cn(CHIP, on ? ON : 'border-line bg-surface text-ink')}
      triggerText={chosen?.label ?? any ?? label}
      active={on}
      value={value}
      onChange={(v) => onChange(v as T | '')}
      searchPlaceholder={searchPlaceholder}
      options={any === undefined ? options : [{ value: '', label: any, icon: anyIcon }, ...options]}
    />
  );
}

/** Tabs with a list's search box: beside them on laptops, under them on phones. */
export function TabsWithSearch({ tabs, search }: { tabs: ReactNode; search: ReactNode }) {
  return (
    // More room on phones, where the tabs pull up what is under them.
    <div className="flex flex-col gap-3 max-sm:gap-5 lg:flex-row lg:items-center">
      <div className="min-w-0 flex-1">{tabs}</div>
      <div className="shrink-0 lg:w-80">{search}</div>
    </div>
  );
}

/** Underlined tabs: in a white card on laptops, part of the header's white block on phones. */
export function TabsBar<T extends string>(props: { items: readonly TabItem<T>[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className="sm:bg-surface sm:rounded-card min-w-0 max-sm:-mx-2 max-sm:-mb-2 sm:px-3 sm:pt-1">
      {/* The kit draws the blue line 1 px below the row, where scrolling rows cut it off. */}
      <Tabs {...props} className="border-none [&_span.bg-primary]:bottom-0" />
    </div>
  );
}
