'use client';

import { ORDER_LIMITS, type ItemVariant, type PublicItem } from '@adsapp/shared';
import { Badge, Button, Chip, EmptyState, Img, Select } from '@adsapp/ui';
import { Minus, Package, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { rupees } from '@/lib/format';

type Sort = 'offers' | 'price-asc' | 'price-desc' | 'discount';

/**
 * Store items (U-09): offer items first (as the server sends them), filter
 * by category and price, sort by price or discount. "Add" shows only when
 * the shop delivers (`canOrder`); the server re-checks on checkout. Items
 * come 50 a page; filters and sorting apply to the items loaded so far.
 * An item with variants shows one row of chips per option (e.g. Size:
 * 500 g / 1 kg, Flavour: Chocolate / Vanilla); the price and Add follow the
 * combination picked (the first in stock to start with). Picking a value the
 * current combination doesn't come in jumps to one that has it.
 * Once the combination is in the cart, Add turns into a − count + stepper;
 * − at 1 shows a bin and takes it out (owner, 20 Dec 2026).
 */
export function ItemsSection({
  items,
  canOrder,
  onAdd,
  quantities = {},
  onSetQuantity,
  onItemTap,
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
  /** The server has more than the items loaded so far (50 a page). */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [offersOnly, setOffersOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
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
      (i) =>
        (!category || i.category === category) &&
        (!offersOnly || i.isOfferItem) &&
        (maxPrice == null || price(i) <= maxPrice),
    );
    if (sort === 'price-asc') return [...list].sort((a, b) => price(a) - price(b));
    if (sort === 'price-desc') return [...list].sort((a, b) => price(b) - price(a));
    if (sort === 'discount')
      return [...list].sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0));
    return list;
  }, [items, category, offersOnly, maxPrice, sort]);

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
      <div className="-mx-1 flex scrollbar-none gap-2 overflow-x-auto px-1">
        <Chip selected={offersOnly} onClick={() => setOffersOnly(!offersOnly)}>
          On offer
        </Chip>
        {categories.map((c) => (
          <Chip
            key={c}
            selected={category === c}
            onClick={() => setCategory(category === c ? null : c)}
          >
            {c}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Price
          <Select
            value={maxPrice ?? ''}
            onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Any price</option>
            <option value={50000}>Under ₹500</option>
            <option value={100000}>Under ₹1,000</option>
            <option value={250000}>Under ₹2,500</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Sort
          <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="offers">Offers first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="discount">Biggest discount</option>
          </Select>
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="text-muted py-8 text-center">No items match. Try another filter.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {shown.map((item) => {
            const size = sizeOf(item);
            const price = size ?? item;
            const inStock = item.inStock && (size?.inStock ?? true);
            return (
              <li key={item.id} className="rounded-card border-line flex gap-3 border p-3">
                <button
                  type="button"
                  onClick={() => onItemTap?.(item)}
                  className="shrink-0"
                  aria-label={item.name}
                >
                  {item.photo ? (
                    <Img
                      src={item.photo.sizes.sm}
                      alt=""
                      className="size-20 rounded-[8px] object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="bg-canvas text-muted flex size-20 items-center justify-center rounded-[8px]">
                      <Package className="size-6" aria-hidden />
                    </span>
                  )}
                </button>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="leading-snug font-semibold">{item.name}</p>
                    {price.discountPercent != null && (
                      <Badge tone="success">{price.discountPercent}% off</Badge>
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
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
                    <p className="flex items-baseline gap-1.5">
                      <span className="font-semibold">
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
                            variant="outline"
                            className="border-primary text-primary-ink hover:bg-primary-soft ml-auto min-w-24 shadow-xs"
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
          {(category || offersOnly || maxPrice != null || sort !== 'offers') && (
            <p className="text-muted text-sm">Filters and sorting cover the items loaded so far.</p>
          )}
        </div>
      )}
    </div>
  );
}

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
                className={`min-h-9 rounded-full border px-3 text-sm font-medium ${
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
      className="bg-primary ml-auto flex min-w-24 shrink-0 animate-[reveal-pop_320ms_cubic-bezier(0.2,1.4,0.4,1)] items-center justify-between rounded-[10px] text-white motion-reduce:animate-none"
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
