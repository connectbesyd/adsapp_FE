'use client';

import { imageSrcSet, type ItemExtra, type ItemVariant, type PublicItem } from '@adsapp/shared';
import { Badge, Button, Chip, cn, EmptyState, Img, SearchSelect } from '@adsapp/ui';
import { Plus } from 'lucide-react';
import { Bike, Package } from '@/components/solid-icons';
import { useMemo, useState } from 'react';
import { lineKey } from '@/lib/cart';
import { rupees } from '@/lib/format';
import { columnImageSizes } from '@/lib/image-sizes';
import { hasChoices, ItemSheet, priceNow } from './item-sheet';
import { buzz, Stepper } from './stepper';

type Sort = 'offers' | 'price-asc' | 'price-desc' | 'discount';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'offers', label: 'Offers first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
];

/** Two cards across on phones, three from `sm` (12 px gaps). */
const PHOTO_SIZES = columnImageSizes({ base: [2, 12], sm: [3, 12] });

/**
 * Store items (U-09): offer items first (as the server sends them), filter by category or
 * "On offer", sort by price or discount: one row of chips with "Sort · Offers first" on the
 * right (22 Dec 2026). Items come 50 a page; filters and sorting apply to the items loaded.
 *
 * Owner's picture, 30 Dec 2026: a grid of cards, two across on phones and three from `sm`,
 * each with a square photo, the name, the price (old one struck through above it) and Add at
 * the bottom right. Tapping the card opens the item sheet. Add puts the item straight in the
 * cart, or opens the sheet when there are sizes or extras to choose from. Once it is in the
 * cart, Add turns into − count + (with the size and its price beside it); with several sizes of it in the cart it says how many and
 * opens the sheet. "Add" shows only when the shop delivers (`canOrder`); the server re-checks
 * on checkout. `highlight` marks items opened from an offer's "Order item" (22 Dec 2026).
 */
export function ItemsSection({
  items,
  canOrder,
  onAdd,
  quantities = {},
  onSetQuantity,
  onItemTap,
  highlight = [],
  freeDeliveryAbove = null,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}: {
  items: PublicItem[];
  canOrder: boolean;
  /** `variant` is the combination picked, for items with variants; `extras` go in with it. */
  onAdd: (
    item: PublicItem,
    variant: ItemVariant | null,
    quantity: number,
    extras: ItemExtra[],
  ) => void;
  /** How many of each item + combination are in this shop's cart, by `lineKey`. */
  quantities?: Record<string, number>;
  /** Sets the count from the stepper; 0 takes it out of the cart. */
  onSetQuantity?: (item: PublicItem, variant: ItemVariant | null, quantity: number) => void;
  onItemTap?: (item: PublicItem) => void;
  /** Items opened from an offer ("Order item"): outlined in the brand colour. */
  highlight?: readonly string[];
  /** Orders from this amount (paise) are delivered free, when the shop charges for delivery. */
  freeDeliveryAbove?: number | null;
  /** The server has more than the items loaded so far (50 a page). */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [offersOnly, setOffersOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('offers');
  /** The item in the sheet; `showPhoto` when opened by tapping the card, not Add. */
  const [open, setOpen] = useState<{ item: PublicItem; showPhoto: boolean } | null>(null);
  const inCart = (item: PublicItem, v: ItemVariant | null) =>
    quantities[lineKey({ itemId: item.id, variantId: v?.id })] ?? 0;

  const categories = useMemo(
    () => [...new Set(items.map((i) => i.category).filter((c): c is string => !!c))],
    [items],
  );

  const shown = useMemo(() => {
    const list = items.filter(
      (i) => (!category || i.category === category) && (!offersOnly || i.isOfferItem),
    );
    if (sort === 'price-asc') return [...list].sort((a, b) => priceNow(a) - priceNow(b));
    if (sort === 'price-desc') return [...list].sort((a, b) => priceNow(b) - priceNow(a));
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
            onClick={() => {
              setCategory(null);
              setOffersOnly(false);
            }}
          >
            All
          </Chip>
          <Chip
            selected={offersOnly}
            onClick={() => setOffersOnly(!offersOnly)}
          >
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
        {/* Not on phones: the button already names the order, and the chips need the room. */}
        <span className="text-muted shrink-0 text-sm max-sm:hidden" aria-hidden>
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
        />
      </div>

      {canOrder && freeDeliveryAbove != null && (
        <p className="bg-success-soft text-success flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-[13px] font-semibold">
          <Bike className="size-4" aria-hidden />
          Free delivery above {rupees(freeDeliveryAbove)}
        </p>
      )}

      {shown.length === 0 ? (
        <p className="text-muted py-8 text-center">No items match. Try another filter.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {shown.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              canOrder={canOrder}
              highlighted={highlight.includes(item.id)}
              inCart={(v) => inCart(item, v)}
              onOpen={() => {
                onItemTap?.(item);
                setOpen({ item, showPhoto: true });
              }}
              onAdd={() => {
                if (hasChoices(item)) return setOpen({ item, showPhoto: false });
                onAdd(item, null, 1, []);
                buzz();
              }}
              onSetQuantity={onSetQuantity && ((v, q) => onSetQuantity(item, v, q))}
            />
          ))}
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
      {open && (
        <ItemSheet
          item={open.item}
          showPhoto={open.showPhoto}
          canOrder={canOrder}
          inCart={(v) => inCart(open.item, v)}
          onAdd={(variant, quantity, extras) => {
            onAdd(open.item, variant, quantity, extras);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

/** The element id of an item's card, for scrolling to it. */
export const shopItemDomId = (id: string) => `shop-item-${id}`;

function ItemCard({
  item,
  canOrder,
  highlighted,
  inCart,
  onOpen,
  onAdd,
  onSetQuantity,
}: {
  item: PublicItem;
  canOrder: boolean;
  highlighted: boolean;
  inCart: (variant: ItemVariant | null) => number;
  onOpen: () => void;
  onAdd: () => void;
  onSetQuantity?: (variant: ItemVariant | null, quantity: number) => void;
}) {
  const inStock =
    item.inStock && (item.variants.length === 0 || item.variants.some((v) => v.inStock));
  /** Each size of it in the cart; the one line of an item without sizes. */
  const lines = (item.variants.length > 0 ? item.variants : [null])
    .map((variant) => ({ variant, quantity: inCart(variant) }))
    .filter((l) => l.quantity > 0);
  const only = lines.length === 1 ? lines[0]! : null;
  /** The size in the cart has its own price; otherwise the cheapest one's ("From"). */
  const price = only?.variant ?? item;
  const from = !only && new Set(item.variants.map(priceNow)).size > 1;

  return (
    <li
      id={shopItemDomId(item.id)}
      aria-current={highlighted || undefined}
      className={cn(
        'flex min-w-0 scroll-mt-24 flex-col gap-2 rounded-[12px] transition-shadow',
        highlighted &&
          'bg-primary-soft/50 ring-primary ring-2 ring-offset-4 ring-offset-[var(--color-surface)]',
      )}
    >
      <button type="button" onClick={onOpen} className="flex flex-col gap-2 text-left">
        <span className="relative block aspect-square w-full overflow-hidden rounded-[12px]">
          {item.photo ? (
            <Img
              src={item.photo.sizes.sm}
              srcSet={imageSrcSet(item.photo)}
              sizes={PHOTO_SIZES}
              alt=""
              className={cn('size-full object-cover', !inStock && 'opacity-50 grayscale')}
              loading="lazy"
            />
          ) : (
            <span className="bg-canvas text-muted flex size-full items-center justify-center">
              <Package className="size-10" aria-hidden />
            </span>
          )}
          {item.discountPercent != null && (
            <Badge tone="success" className="absolute top-2 left-2">
              {item.discountPercent}% off
            </Badge>
          )}
        </span>
        <span className="line-clamp-2 text-[15px] leading-5 font-bold break-words">
          {item.name}
        </span>
      </button>
      {only?.variant && <p className="text-muted -mt-1.5 truncate text-xs">{only.variant.label}</p>}
      {/* The same height with or without an old price, so prices and buttons line up across a row. */}
      <div className="mt-auto flex min-h-10 flex-wrap items-center justify-between gap-x-1 gap-y-2">
        <p className="flex min-w-min flex-1 flex-col">
          {(from || price.offerPrice != null) && (
            <span className="text-muted text-xs">
              {from && 'From '}
              {price.offerPrice != null && (
                <span className="line-through">{rupees(price.price)}</span>
              )}
            </span>
          )}
          <span className="text-base leading-6 font-extrabold">{rupees(priceNow(price))}</span>
        </p>
        {canOrder &&
          (only && onSetQuantity ? (
            <Stepper
              name={only.variant ? `${item.name} ${only.variant.label}` : item.name}
              quantity={only.quantity}
              onChange={(q) => onSetQuantity(only.variant, q)}
            />
          ) : inStock || lines.length > 0 ? (
            <Button
              size="sm"
              variant={lines.length > 0 ? 'primary' : 'soft'}
              className="border-primary/30 ml-auto h-9 min-w-[72px] border px-2.5 font-bold pointer-coarse:h-9"
              aria-label={lines.length > 0 ? undefined : `Add ${item.name}`}
              leftIcon={
                lines.length > 0 ? undefined : <Plus className="size-4" strokeWidth={2.5} />
              }
              onClick={onAdd}
            >
              {lines.length > 0
                ? `${lines.reduce((sum, l) => sum + l.quantity, 0)} in cart`
                : 'Add'}
            </Button>
          ) : (
            <span className="text-muted ml-auto text-[13px] font-semibold">Out of stock</span>
          ))}
      </div>
    </li>
  );
}
