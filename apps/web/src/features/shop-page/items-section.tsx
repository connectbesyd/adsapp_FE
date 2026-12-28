'use client';

import { ORDER_LIMITS, type ItemVariant, type PublicItem } from '@adsapp/shared';
import { Badge, Button, Chip, cn, EmptyState, Img, SearchSelect } from '@adsapp/ui';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Package } from '@/components/solid-icons';
import { useMemo, useState } from 'react';
import { rupees } from '@/lib/format';

type Sort = 'offers' | 'price-asc' | 'price-desc' | 'discount';

/** Small chips for the filter row (owner's mockup, 22 Dec 2026). */
const SMALL_CHIP = 'h-8 px-3 text-[13px] pointer-coarse:h-9';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'offers', label: 'Offers first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
];

/**
 * Store items (U-09): offer items first (as the server sends them), filter
 * by category or "On offer", sort by price or discount. Owner's layout (22 Dec 2026): one row of
 * chips (All, On offer, categories) with "Sort · Offers first ⌄" on the right; no price filter. One item per row on
 * every screen: photo, name, sizes and price, with the discount top right and "+ Add" bottom right (owner's picture,
 * 27 Dec 2026). "Add" shows only when
 * the shop delivers (`canOrder`); the server re-checks on checkout. Items
 * come 50 a page; filters and sorting apply to the items loaded so far.
 * An item with variants shows one row of chips per option (e.g. Size:
 * 500 g / 1 kg, Flavour: Chocolate / Vanilla); the price and Add follow the
 * combination picked (the first in stock to start with). Picking a value the
 * current combination doesn't come in jumps to one that has it.
 * Once the combination is in the cart, Add turns into a − count + stepper;
 * − at 1 shows a bin and takes it out (owner, 20 Dec 2026).
 * `highlight` marks items opened from an offer's "Order item" (22 Dec 2026), as if tapped.
 */
export function ItemsSection({
  items,
  canOrder,
  onAdd,
  quantities = {},
  onSetQuantity,
  onItemTap,
  highlight = [],
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}: {
  items: PublicItem[];
  canOrder: boolean;
  /** `variant` is the combination picked, for items with variants. */
  onAdd: (item: PublicItem, variant: ItemVariant | null) => void;
  /** How many of each item + combination are in this shop's cart, by `lineKey`. */
  quantities?: Record<string, number>;
  /** Sets the count from the stepper; 0 takes it out of the cart. */
  onSetQuantity?: (item: PublicItem, variant: ItemVariant | null, quantity: number) => void;
  onItemTap?: (item: PublicItem) => void;
  /** Items opened from an offer ("Order item"): outlined in the brand colour. */
  highlight?: readonly string[];
  /** The server has more than the items loaded so far (50 a page). */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [offersOnly, setOffersOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('offers');
  /** Variant picked per item id. */
  const [picked, setPicked] = useState<Record<string, string>>({});
  const sizeOf = (item: PublicItem): ItemVariant | null =>
    item.variants.length === 0
      ? null
      : (item.variants.find((v) => v.id === picked[item.id]) ??
        item.variants.find((v) => v.inStock) ??
        item.variants[0]!);
  /** Picks value `value` of option `k`, keeping the other values when that combination exists. */
  function pick(item: PublicItem, current: ItemVariant, k: number, value: string) {
    const val = (v: ItemVariant, i: number) => v.options[i] ?? v.label;
    const n = Math.max(item.optionNames.length, 1);
    const wanted = Array.from({ length: n }, (_, i) => (i === k ? value : val(current, i)));
    const same = (v: ItemVariant) => wanted.every((o, i) => val(v, i) === o);
    const next =
      item.variants.find(same) ??
      item.variants.find((v) => val(v, k) === value && v.inStock) ??
      item.variants.find((v) => val(v, k) === value);
    if (next) setPicked((p) => ({ ...p, [item.id]: next.id }));
  }

  const categories = useMemo(
    () => [...new Set(items.map((i) => i.category).filter((c): c is string => !!c))],
    [items],
  );

  const shown = useMemo(() => {
    const price = (i: PublicItem) => i.offerPrice ?? i.price;
    const list = items.filter(
      (i) => (!category || i.category === category) && (!offersOnly || i.isOfferItem),
    );
    if (sort === 'price-asc') return [...list].sort((a, b) => price(a) - price(b));
    if (sort === 'price-desc') return [...list].sort((a, b) => price(b) - price(a));
    if (sort === 'discount')
      return [...list].sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0));
    return list;
  }, [items, category, offersOnly, sort]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Package className="size-6" />}
        title="No items listed"
        body="This shop shares its deals as offers."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <div
          role="toolbar"
          aria-label="Filter items"
          // Fades out at the right, so a chip cut off on a small phone doesn't run into "Sort".
          className="-ml-1 flex min-w-0 flex-1 scrollbar-none gap-2 overflow-x-auto mask-r-from-[calc(100%-16px)] py-0.5 pr-4 pl-1"
        >
          <Chip
            selected={!category && !offersOnly}
            className={SMALL_CHIP}
            onClick={() => {
              setCategory(null);
              setOffersOnly(false);
            }}
          >
            All
          </Chip>
          <Chip
            className={SMALL_CHIP}
            selected={offersOnly}
            onClick={() => setOffersOnly(!offersOnly)}
          >
            On offer
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c}
              selected={category === c}
              className={SMALL_CHIP}
              onClick={() => setCategory(category === c ? null : c)}
            >
              {c}
            </Chip>
          ))}
        </div>
        <span className="text-muted shrink-0 text-sm" aria-hidden>
          Sort
        </span>
        <SearchSelect
          aria-label="Sort items"
          variant="chip"
          searchable={false}
          active={false}
          value={sort}
          onChange={(v) => setSort(v as Sort)}
          triggerText={
            sort === 'offers' ? 'Offers first' : SORTS.find((x) => x.value === sort)!.label
          }
          options={SORTS}
          className={cn(SMALL_CHIP, 'shrink-0')}
        />
      </div>

      {shown.length === 0 ? (
        <p className="text-muted py-8 text-center">No items match. Try another filter.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((item) => {
            const size = sizeOf(item);
            const price = size ?? item;
            const inStock = item.inStock && (size?.inStock ?? true);
            const picked = highlight.includes(item.id);
            return (
              <li
                key={item.id}
                id={shopItemDomId(item.id)}
                aria-current={picked || undefined}
                className={cn(
                  'rounded-card flex scroll-mt-24 gap-3 border p-2.5 transition-shadow',
                  picked
                    ? 'border-primary bg-primary-soft/50 ring-primary/20 ring-4'
                    : 'border-line',
                )}
              >
                <button
                  type="button"
                  onClick={() => onItemTap?.(item)}
                  className="shrink-0 self-start"
                  aria-label={item.name}
                >
                  {item.photo ? (
                    <Img
                      src={item.photo.sizes.sm}
                      alt=""
                      className="size-[72px] rounded-[10px] object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="bg-canvas text-muted flex size-[72px] items-center justify-center rounded-[10px]">
                      <Package className="size-6" aria-hidden />
                    </span>
                  )}
                </button>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 text-[15px] leading-5 font-bold break-words">
                      {item.name}
                    </p>
                    {price.discountPercent != null && (
                      // Taller than the name's line: the margin keeps the text below it in place.
                      <Badge tone="success" className="-mb-1">
                        {price.discountPercent}% off
                      </Badge>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-muted line-clamp-1 text-sm">{item.description}</p>
                  )}
                  {size && (
                    <OptionPicker
                      item={item}
                      current={size}
                      onPick={(k, v) => pick(item, size, k, v)}
                    />
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-baseline gap-1.5">
                      <span className="text-base font-bold">
                        {rupees(price.offerPrice ?? price.price)}
                      </span>
                      {price.offerPrice != null && (
                        <span className="text-muted text-sm line-through">
                          {rupees(price.price)}
                        </span>
                      )}
                    </p>
                    {canOrder &&
                      (inStock ? (
                        (quantities[`${item.id}/${size?.id ?? ''}`] ?? 0) > 0 && onSetQuantity ? (
                          <Stepper
                            name={size ? `${item.name} ${size.label}` : item.name}
                            quantity={quantities[`${item.id}/${size?.id ?? ''}`]!}
                            onChange={(q) => onSetQuantity(item, size, q)}
                          />
                        ) : (
                          <Button
                            size="sm"
                            variant="soft"
                            className="border-primary/30 ml-auto h-9 min-w-20 border font-semibold pointer-coarse:h-9"
                            leftIcon={<Plus className="size-4" strokeWidth={2.5} />}
                            onClick={() => {
                              onAdd(item, size);
                              buzz();
                            }}
                          >
                            Add
                          </Button>
                        )
                      ) : (
                        <span className="text-muted text-sm font-semibold">Out of stock</span>
                      ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {hasMore && (
        <div className="flex flex-col items-center gap-1.5">
          <Button variant="outline" loading={loadingMore} onClick={onLoadMore}>
            Show more items
          </Button>
          {(category || offersOnly || sort !== 'offers') && (
            <p className="text-muted text-sm">Filters and sorting cover the items loaded so far.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** The element id of an item's card, for scrolling to it. */
export const shopItemDomId = (id: string) => `shop-item-${id}`;

/** Values of option `k` in the order the shop listed its variants. */
function valuesOf(item: PublicItem, k: number): string[] {
  return [...new Set(item.variants.map((v) => v.options[k] ?? v.label))];
}

/**
 * One chip row per option. A value is struck through when, with the other
 * values picked, it is out of stock, and faded when that combination isn't
 * sold (tapping it switches to a combination that is).
 */
function OptionPicker({
  item,
  current,
  onPick,
}: {
  item: PublicItem;
  current: ItemVariant;
  onPick: (k: number, value: string) => void;
}) {
  // Items saved before option names existed have one unnamed option (the label).
  const names = item.optionNames.length > 0 ? item.optionNames : ['Size'];
  const valueOf = (v: ItemVariant, k: number) => v.options[k] ?? v.label;
  return (
    <div className="flex flex-col gap-1.5">
      {names.map((name, k) => (
        <div
          key={name}
          role="radiogroup"
          aria-label={`${name} of ${item.name}`}
          className="flex flex-wrap items-center gap-1.5"
        >
          {names.length > 1 && <span className="text-muted text-xs font-medium">{name}</span>}
          {valuesOf(item, k).map((value) => {
            const selected = valueOf(current, k) === value;
            const match = item.variants.find((v) =>
              names.every((_, i) => valueOf(v, i) === (i === k ? value : valueOf(current, i))),
            );
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onPick(k, value)}
                className={`min-h-8 rounded-full border px-2.5 text-[13px] font-medium ${
                  selected ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line'
                } ${!match ? 'text-muted border-dashed' : match.inStock ? '' : 'text-muted line-through'}`}
              >
                {value}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** A tiny tap on phones that can, so adding feels like it took. */
function buzz() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(10);
}

/** − count + in the Add button's place; − at 1 is a bin that takes the item out. */
function Stepper({
  name,
  quantity,
  onChange,
}: {
  name: string;
  quantity: number;
  onChange: (q: number) => void;
}) {
  const last = quantity <= 1;
  const btn =
    'flex size-9 items-center justify-center rounded-full transition-[background-color,transform] duration-150 enabled:active:scale-90 pointer-fine:hover:bg-white/15 disabled:opacity-40 pointer-coarse:size-11 motion-reduce:enabled:active:scale-100';
  return (
    <div
      role="group"
      aria-label={`${name} in cart`}
      // The touch size is 8 px taller than Add: the margin keeps the row from jumping.
      className="bg-primary ml-auto flex min-w-24 shrink-0 animate-[reveal-pop_320ms_cubic-bezier(0.2,1.4,0.4,1)] items-center justify-between rounded-[10px] text-white motion-reduce:animate-none pointer-coarse:-my-1"
    >
      <button
        type="button"
        className={btn}
        aria-label={last ? `Remove ${name} from cart` : `One less ${name}`}
        onClick={() => {
          onChange(quantity - 1);
          buzz();
        }}
      >
        {last ? (
          <Trash2 className="size-4" aria-hidden />
        ) : (
          <Minus className="size-4" strokeWidth={2.5} aria-hidden />
        )}
      </button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={btn}
        aria-label={`One more ${name}`}
        disabled={quantity >= ORDER_LIMITS.MAX_QUANTITY}
        onClick={() => {
          onChange(quantity + 1);
          buzz();
        }}
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
      </button>
    </div>
  );
}
