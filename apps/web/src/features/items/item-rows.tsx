'use client';

import { type Item } from '@adsapp/shared';
import { Badge, Button, cn, IconButton, Img } from '@adsapp/ui';
import { Ellipsis, Eye, EyeOff, Pencil } from 'lucide-react';
import { Package } from '@/components/solid-icons';
import { useEffect, useId, useRef, useState } from 'react';
import { plural, rupees } from '@/lib/format';

/** Grid of the laptop table: item, price, for delivery, actions (22 Dec 2026 design). */
const COLUMNS = 'md:grid md:grid-cols-[minmax(0,1fr)_10rem_11rem_auto] md:items-center md:gap-4';

/**
 * The owner's items list, 22 Dec 2026 design: a table on laptops (item, price, an
 * "Available" switch, Edit, ⋯) and cards on phones (switch and a pencil). The switch is the
 * item's in-stock flag: off keeps the item listed but customers can't order it.
 * `stock` holds switches still being saved, so they move at once.
 */
export function ItemRows({
  items,
  editable,
  stock,
  busy,
  onStock,
  onHidden,
  onEdit,
}: {
  items: Item[];
  editable: boolean;
  /** Switches being saved, with the value they started from. */
  stock: ReadonlyMap<string, { value: boolean; from: boolean }>;
  busy: ReadonlySet<string>;
  onStock: (item: Item, inStock: boolean) => void;
  onHidden: (item: Item, isHidden: boolean) => void;
  onEdit: (item: Item) => void;
}) {
  return (
    <div className="rounded-card bg-surface overflow-hidden">
      <div
        aria-hidden
        className={cn(
          'bg-subtle text-muted hidden px-5 py-3 text-xs font-bold tracking-wide uppercase',
          COLUMNS,
        )}
      >
        <span className="pl-[76px]">Item</span>
        <span>Price</span>
        <span>For delivery</span>
        <span className="w-[136px]" />
      </div>
      <ul className="divide-line divide-y">
        {items.map((i) => (
          <ItemRow
            key={i.id}
            item={i}
            editable={editable}
            inStock={shownStock(i, stock.get(i.id))}
            busy={busy.has(i.id)}
            onStock={(v) => onStock(i, v)}
            onHidden={(v) => onHidden(i, v)}
            onEdit={() => onEdit(i)}
          />
        ))}
      </ul>
    </div>
  );
}

/** A switch being saved shows its new value until the list itself has changed. */
function shownStock(item: Item, pending?: { value: boolean; from: boolean }): boolean {
  return pending && pending.from === item.inStock ? pending.value : item.inStock;
}

function ItemRow({
  item,
  editable,
  inStock,
  busy,
  onStock,
  onHidden,
  onEdit,
}: {
  item: Item;
  editable: boolean;
  inStock: boolean;
  busy: boolean;
  onStock: (v: boolean) => void;
  onHidden: (v: boolean) => void;
  onEdit: () => void;
}) {
  const badge = offerBadge(item);
  return (
    <li className={cn('flex items-center gap-3 p-4 md:px-5', COLUMNS)}>
      <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
        {item.photo ? (
          <Img
            src={item.photo.sizes.sm}
            alt=""
            className="size-[60px] shrink-0 rounded-[12px] object-cover"
          />
        ) : (
          <span className="bg-canvas text-muted flex size-[60px] shrink-0 items-center justify-center rounded-[12px]">
            <Package className="size-5" aria-hidden />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="line-clamp-2 font-bold break-words md:text-[17px]">{item.name}</span>
            {badge && <Badge tone="success">{badge}</Badge>}
            {item.isHidden && <Badge tone="neutral">Hidden</Badge>}
          </p>
          <p className="text-muted text-sm">
            {item.category ?? 'No category'}
            {item.variants.length > 0 && <> · {plural(item.variants.length, 'choice')}</>}
          </p>
          <Price item={item} className="md:hidden" />
        </div>
      </div>
      <Price item={item} className="hidden md:block" />
      <div className="flex items-center gap-2.5">
        <StockSwitch
          name={item.name}
          checked={inStock}
          disabled={!editable || busy}
          onChange={onStock}
        />
        <span
          className={cn(
            'hidden text-sm font-semibold md:inline',
            inStock ? 'text-success' : 'text-muted',
          )}
        >
          {inStock ? 'Available' : 'Out of stock'}
        </span>
      </div>
      {editable && (
        <div className="flex items-center gap-1 md:w-[136px] md:justify-end">
          <Button variant="outline" className="hidden md:inline-flex" onClick={onEdit}>
            Edit
          </Button>
          <IconButton
            label={`Edit ${item.name}`}
            tone="outline"
            className="md:hidden"
            onClick={onEdit}
          >
            <Pencil className="size-[18px]" />
          </IconButton>
          <RowMenu item={item} disabled={busy} onHidden={onHidden} />
        </div>
      )}
    </li>
  );
}

/**
 * "15% off" when the item's price has an offer; "On offer" when only some of its choices do
 * (the item's own price is its cheapest choice's).
 */
export function offerBadge(item: Item): string | null {
  if (item.discountPercent) return `${item.discountPercent}% off`;
  if (item.variants.some((v) => v.offerPrice != null)) return 'On offer';
  return null;
}

/** "from ₹169 ₹199": bold selling price, the old price struck through. */
function Price({ item, className }: { item: Item; className?: string }) {
  return (
    <p className={cn('text-ink whitespace-nowrap', className)}>
      {item.variants.length > 0 && <span className="text-muted text-sm">from </span>}
      <strong className="font-bold md:text-[17px]">{rupees(item.offerPrice ?? item.price)}</strong>
      {item.offerPrice != null && (
        <>
          {' '}
          <s className="text-muted text-sm">{rupees(item.price)}</s>
        </>
      )}
    </p>
  );
}

/** The green "Available" switch; the label names the item for screen readers. */
function StockSwitch({
  name,
  checked,
  disabled,
  onChange,
}: {
  name: string;
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`${name} available for delivery`}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      // 44 px tap area around the 28 px track.
      className="group -my-2 inline-flex h-11 shrink-0 items-center disabled:cursor-not-allowed"
    >
      <span
        className={cn(
          'relative inline-flex h-7 w-12 items-center rounded-full transition-colors group-disabled:opacity-50',
          checked ? 'bg-success' : 'bg-line-strong/60',
        )}
      >
        <span
          className={cn(
            'inline-block size-[22px] rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-[23px]' : 'translate-x-[3px]',
          )}
        />
      </span>
    </button>
  );
}

/** The laptop row's ⋯ menu: hide from customers, or show again. Phones use the item form. */
function RowMenu({
  item,
  disabled,
  onHidden,
}: {
  item: Item;
  disabled: boolean;
  onHidden: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close on a tap outside or Escape; focus the first item when it opens.
  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative hidden md:block">
      <IconButton
        label={`More options for ${item.name}`}
        tone="plain"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Ellipsis className="size-5 rotate-90" />
      </IconButton>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="rounded-card border-line bg-surface absolute top-full right-0 z-20 mt-1 min-w-52 border p-1 shadow-lg"
        >
          <button
            ref={first}
            type="button"
            role="menuitem"
            className="hover:bg-subtle focus-visible:bg-subtle flex min-h-11 w-full items-center gap-2.5 rounded-[9px] px-3 text-sm font-semibold focus-visible:outline-none"
            onClick={() => {
              setOpen(false);
              onHidden(!item.isHidden);
            }}
          >
            {item.isHidden ? (
              <>
                <Eye className="size-4" aria-hidden /> Show to customers
              </>
            ) : (
              <>
                <EyeOff className="size-4" aria-hidden /> Hide from customers
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
