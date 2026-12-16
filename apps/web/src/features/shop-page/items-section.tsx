'use client';

import { type ItemVariant, type PublicItem } from '@adsapp/shared';
import { Badge, Button, Chip, EmptyState, Img, Select } from '@adsapp/ui';
import { Package, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { rupees } from '@/lib/format';

type Sort = 'offers' | 'price-asc' | 'price-desc' | 'discount';

/**
 * Store items (U-09): offer items first (as the server sends them), filter
 * by category and price, sort by price or discount. "Add" shows only when
 * the shop delivers (`canOrder`); the server re-checks on checkout. Items
 * come 50 a page; filters and sorting apply to the items loaded so far.
 * An item with sizes (e.g. 2 kg / 5 kg) shows them as chips; the price and
 * Add follow the size picked (the first in stock to start with).
 */
export function ItemsSection({
  items,
  canOrder,
  onAdd,
  onItemTap,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}: {
  items: PublicItem[];
  canOrder: boolean;
  /** `variant` is the size picked, for items with sizes. */
  onAdd: (item: PublicItem, variant: ItemVariant | null) => void;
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
  /** Size picked per item id. */
  const [picked, setPicked] = useState<Record<string, string>>({});
  const sizeOf = (item: PublicItem): ItemVariant | null =>
    item.variants.length === 0
      ? null
      : (item.variants.find((v) => v.id === picked[item.id]) ?? item.variants.find((v) => v.inStock) ?? item.variants[0]!);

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
    if (sort === 'discount') return [...list].sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0));
    return list;
  }, [items, category, offersOnly, maxPrice, sort]);

  if (items.length === 0) {
    return <EmptyState icon={<Package className="size-6" />} title="No items listed" body="This shop shares its deals as offers." />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1">
        <Chip selected={offersOnly} onClick={() => setOffersOnly(!offersOnly)}>
          On offer
        </Chip>
        {categories.map((c) => (
          <Chip key={c} selected={category === c} onClick={() => setCategory(category === c ? null : c)}>
            {c}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Price
          <Select value={maxPrice ?? ''} onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : null)}>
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
        <p className="py-8 text-center text-muted">No items match. Try another filter.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {shown.map((item) => {
            const size = sizeOf(item);
            const price = size ?? item;
            const inStock = item.inStock && (size?.inStock ?? true);
            return (
            <li key={item.id} className="flex gap-3 rounded-card border border-line p-3">
              <button type="button" onClick={() => onItemTap?.(item)} className="shrink-0" aria-label={item.name}>
                {item.photo ? (
                  <Img src={item.photo.sizes.sm} alt="" className="size-20 rounded-[8px] object-cover" loading="lazy" />
                ) : (
                  <span className="flex size-20 items-center justify-center rounded-[8px] bg-canvas text-muted">
                    <Package className="size-6" aria-hidden />
                  </span>
                )}
              </button>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold leading-snug">{item.name}</p>
                  {price.discountPercent != null && <Badge tone="success">{price.discountPercent}% off</Badge>}
                </div>
                {item.description && <p className="line-clamp-1 text-sm text-muted">{item.description}</p>}
                {item.variants.length > 0 && (
                  <div role="radiogroup" aria-label={`Size of ${item.name}`} className="flex flex-wrap gap-1.5">
                    {item.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={size?.id === v.id}
                        onClick={() => setPicked((p) => ({ ...p, [item.id]: v.id }))}
                        className={`min-h-9 rounded-full border px-3 text-sm font-medium ${
                          size?.id === v.id ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line'
                        } ${v.inStock ? '' : 'text-muted line-through'}`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-auto flex items-end justify-between gap-2">
                  <p className="flex items-baseline gap-1.5">
                    <span className="font-semibold">{rupees(price.offerPrice ?? price.price)}</span>
                    {price.offerPrice != null && <span className="text-sm text-muted line-through">{rupees(price.price)}</span>}
                  </p>
                  {canOrder &&
                    (inStock ? (
                      <Button size="sm" variant="soft" leftIcon={<Plus className="size-4" />} onClick={() => onAdd(item, size)}>
                        Add
                      </Button>
                    ) : (
                      <span className="text-sm font-semibold text-muted">Out of stock</span>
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
          {(category || offersOnly || maxPrice != null || sort !== 'offers') && <p className="text-sm text-muted">Filters and sorting cover the items loaded so far.</p>}
        </div>
      )}
    </div>
  );
}
