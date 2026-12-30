'use client';

import { type AdminShopSummary } from '@adsapp/shared';
import { Avatar } from '@adsapp/ui';
import { useState } from 'react';
import { useShops } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';
import { words } from './status';
import { SuggestBox, suggestRows } from './suggest-box';

export interface ShopPick {
  id: string;
  name: string;
}

/**
 * Filter by one shop, found by its name or its owner's name, phone or email. Like PlaceBox: only a
 * suggestion that was taken filters, by a tap or Enter for the first one; other text goes away when
 * the box is left, so the box always says whose figures the page shows.
 */
export function ShopBox({
  value,
  onChange,
  label,
  placeholder = 'Shop, owner, phone or email',
  className,
}: {
  value: ShopPick | null;
  onChange: (shop: ShopPick | null) => void;
  /** For screen readers: "Search revenue by shop". */
  label: string;
  placeholder?: string;
  className?: string;
}) {
  const [text, setText] = useState(value?.name ?? '');
  const typed = text.trim();
  const q = useDebounced(typed, 300);
  /** The box holds the picked shop's name: nothing to look for. */
  const looking = typed !== '' && typed !== value?.name;
  const shops = useShops({ q }, looking && q !== '');
  const searching = q !== typed || shops.isPending || shops.isPlaceholderData;
  const found = looking ? (shops.data?.pages.flatMap((p) => p.shops) ?? []) : [];
  const rows = suggestRows(found, typed, !searching, (s) => s.name);

  function pick(shop: AdminShopSummary) {
    setText(shop.name);
    onChange({ id: shop.id, name: shop.name });
  }

  return (
    <SuggestBox
      className={className}
      aria-label={label}
      placeholder={placeholder}
      maxLength={100}
      value={text}
      onChange={(next) => {
        setText(next);
        if (!next.trim() && value) onChange(null);
      }}
      onFocus={(e) => e.target.select()}
      loading={looking && searching && !shops.isError}
      empty={
        !looking
          ? undefined
          : shops.isError
            ? "Shops couldn't load. Try again."
            : `No shop like “${typed}”.`
      }
      items={rows.map((s) => ({
        key: s.id,
        label: s.name,
        sub: [words(s.planCode), words(s.status), s.place?.district].filter(Boolean).join(' · '),
        icon: (
          <Avatar
            name={s.name}
            src={s.signboardPhoto?.sizes.sm}
            size="sm"
            className="rounded-[10px]"
          />
        ),
        group: shops.data?.pages[0]?.closest && !searching ? 'Did you mean' : 'Shops',
        shop: s,
      }))}
      onPick={(row) => pick(row.shop)}
      onEnter={() => looking && !searching && rows[0] && pick(rows[0])}
      onLeave={() => setText(value?.name ?? '')}
    />
  );
}
