'use client';

import {
  imageSrcSet,
  type ItemExtra,
  type ItemExtraGroup,
  type ItemVariant,
  ORDER_LIMITS,
  type PublicItem,
} from '@adsapp/shared';
import { Badge, Button, cn, Img, Sheet } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Package } from '@/components/solid-icons';
import { rupees } from '@/lib/format';
import { buzz, Stepper } from './stepper';

/** What it costs now: the offer price when it has one. */
export const priceNow = (p: { price: number; offerPrice: number | null }) =>
  p.offerPrice ?? p.price;

/** Sizes to pick or extras to add: Add opens the sheet instead of adding straight away. */
export const hasChoices = (item: PublicItem) =>
  item.variants.length > 0 || (item.extraGroups?.length ?? 0) > 0;

const extraKey = (e: Pick<ItemExtra, 'itemId' | 'variantId'>) => `${e.itemId}/${e.variantId ?? ''}`;

/**
 * One item of a shop, opened from its card (owner's picture, 30 Dec 2026): pick a size, tick
 * extras ("Choose your sides · Select up to 4"), set how many, and "Add item | ₹199".
 * Extras are other items of the shop at their own price; they go into the cart as lines of
 * their own, as many as the item itself. `showPhoto`: opened by tapping the photo, so it
 * shows it large. Without `canOrder` it only shows the item.
 */
export function ItemSheet({
  item,
  canOrder,
  showPhoto,
  inCart,
  onAdd,
  onClose,
}: {
  item: PublicItem;
  canOrder: boolean;
  showPhoto: boolean;
  /** How many of this combination are in the cart already. */
  inCart: (variant: ItemVariant | null) => number;
  onAdd: (variant: ItemVariant | null, quantity: number, extras: ItemExtra[]) => void;
  onClose: () => void;
}) {
  const [variant, setVariant] = useState<ItemVariant | null>(
    () => item.variants.find((v) => v.inStock) ?? item.variants[0] ?? null,
  );
  const [count, setCount] = useState(1);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());

  const groups = canOrder ? (item.extraGroups ?? []) : [];
  const extras = groups.flatMap((g) => g.choices).filter((c) => ticked.has(extraKey(c)));
  const price = variant ?? item;
  const inStock = item.inStock && (variant?.inStock ?? true);
  const already = inCart(variant);
  const room = ORDER_LIMITS.MAX_QUANTITY - already;
  const quantity = Math.min(count, Math.max(room, 1));
  const total = (priceNow(price) + extras.reduce((sum, e) => sum + e.price, 0)) * quantity;

  return (
    <Sheet
      open
      onClose={onClose}
      size="sm"
      title={<span className="text-lg leading-6 break-words">{item.name}</span>}
      icon={
        showPhoto ? undefined : item.photo ? (
          <Img src={item.photo.sizes.sm} alt="" className="size-11 rounded-[12px] object-cover" />
        ) : (
          <Package />
        )
      }
      footerNote={
        already > 0
          ? `${already} ${variant ? `× ${variant.label} ` : ''}in your cart already${room <= 0 ? `, the most you can order` : ''}`
          : undefined
      }
      footer={
        canOrder ? (
          inStock ? (
            <div className="flex w-full items-center gap-3">
              <Stepper
                kind="pick"
                name={item.name}
                quantity={quantity}
                max={Math.max(room, 1)}
                onChange={setCount}
              />
              <Button
                size="lg"
                className="min-w-0 flex-1"
                disabled={room <= 0}
                onClick={() => {
                  onAdd(variant, quantity, extras);
                  buzz();
                }}
              >
                Add item | {rupees(total)}
              </Button>
            </div>
          ) : (
            <Button size="lg" className="w-full" disabled>
              Out of stock
            </Button>
          )
        ) : undefined
      }
    >
      <div className="flex flex-col gap-5">
        {showPhoto && item.photo && (
          <Img
            src={item.photo.sizes.md}
            srcSet={imageSrcSet(item.photo)}
            sizes="(min-width: 640px) 344px, calc(100vw - 40px)"
            alt=""
            className="bg-canvas max-h-[45dvh] w-full rounded-[14px] object-contain"
          />
        )}
        <div className="flex flex-col gap-1.5">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold">{rupees(priceNow(price))}</span>
            {price.offerPrice != null && (
              <span className="text-muted text-sm line-through">{rupees(price.price)}</span>
            )}
            {price.discountPercent != null && (
              <Badge tone="success">{price.discountPercent}% off</Badge>
            )}
          </p>
          {item.description && (
            <p className="text-muted text-sm whitespace-pre-line">{item.description}</p>
          )}
        </div>
        {variant && <OptionPicker item={item} current={variant} onChange={setVariant} />}
        {groups.map((g) => (
          <ExtraGroup key={g.id} group={g} ticked={ticked} onChange={setTicked} />
        ))}
      </div>
    </Sheet>
  );
}

/** The line above a list of choices: what to pick, how many, and a button on the right. */
function ChoiceHead({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[15px] leading-5 font-bold break-words">{title}</p>
        {note && <p className="text-muted text-[13px]">{note}</p>}
      </div>
      {action}
    </div>
  );
}

/** "Choose your sides · Select up to 4 · Select all" and a tick row per extra. */
function ExtraGroup({
  group,
  ticked,
  onChange,
}: {
  group: ItemExtraGroup;
  ticked: ReadonlySet<string>;
  onChange: (next: ReadonlySet<string>) => void;
}) {
  const keys = group.choices.map(extraKey);
  const picked = keys.filter((k) => ticked.has(k)).length;
  /** The shop's limit doesn't bind: every extra can be ticked. */
  const any = group.max >= keys.length;
  const all = picked === keys.length;
  /** One photo in the list: the rows without one keep its place, so the names line up. */
  const photos = group.choices.some((c) => c.photoUrl);
  const without = (drop: string[]) => new Set([...ticked].filter((k) => !drop.includes(k)));
  function toggle(key: string) {
    if (ticked.has(key)) onChange(without([key]));
    // Only one allowed: the new one takes the other's place.
    else onChange(new Set(group.max === 1 ? without(keys) : ticked).add(key));
  }
  return (
    <section aria-label={group.name} className="flex flex-col gap-2">
      <ChoiceHead
        title={group.name}
        note={any ? 'Select as many as you like' : `Select up to ${group.max}`}
        action={
          any && keys.length > 1 ? (
            <button
              type="button"
              className="text-primary-ink -my-2 shrink-0 py-2 text-sm font-bold"
              onClick={() => onChange(all ? without(keys) : new Set([...ticked, ...keys]))}
            >
              {all ? 'Clear all' : 'Select all'}
            </button>
          ) : undefined
        }
      />
      <ul className="border-line divide-line divide-y rounded-[14px] border">
        {group.choices.map((c, i) => {
          const key = keys[i]!;
          const on = ticked.has(key);
          const full = !on && group.max > 1 && picked >= group.max;
          return (
            <li key={key}>
              <label
                className={cn(
                  'flex min-h-12 items-center gap-3 px-3 py-2 text-sm',
                  full ? 'cursor-not-allowed opacity-45' : 'cursor-pointer',
                )}
              >
                {c.photoUrl ? (
                  <Img
                    src={c.photoUrl}
                    alt=""
                    loading="lazy"
                    className="size-9 shrink-0 rounded-[8px] object-cover"
                  />
                ) : (
                  photos && (
                    <span className="bg-canvas text-muted flex size-9 shrink-0 items-center justify-center rounded-[8px]">
                      <Package className="size-4" aria-hidden />
                    </span>
                  )
                )}
                <span className="min-w-0 flex-1 font-medium break-words">
                  {c.name}
                  {c.variantLabel && <span className="text-muted"> · {c.variantLabel}</span>}
                </span>
                <span className="shrink-0 font-semibold">+ {rupees(c.price)}</span>
                <span className="relative flex size-[22px] shrink-0">
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={full}
                    onChange={() => toggle(key)}
                    className="peer border-line-strong bg-surface checked:border-primary checked:bg-primary focus-visible:outline-primary size-[22px] cursor-pointer appearance-none rounded-[7px] border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed"
                  />
                  <Check
                    className="pointer-events-none absolute inset-0 m-auto size-4 text-white opacity-0 peer-checked:opacity-100"
                    strokeWidth={3}
                    aria-hidden
                  />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A variant's value for option `k`; items saved before option names existed only have a label. */
const valueOf = (v: ItemVariant, k: number) => v.options[k] ?? v.label;

/**
 * One chip row per option (e.g. Size: 500 g / 1 kg, Flavour: Chocolate / Vanilla). A value is
 * struck through when, with the other values picked, it is out of stock, and faded when that
 * combination isn't sold (tapping it switches to a combination that is).
 */
function OptionPicker({
  item,
  current,
  onChange,
}: {
  item: PublicItem;
  current: ItemVariant;
  onChange: (next: ItemVariant) => void;
}) {
  const names = item.optionNames.length > 0 ? item.optionNames : ['Size'];
  /** The variant that differs from the current one only in option `k`. */
  const matchOf = (k: number, value: string) =>
    item.variants.find((v) =>
      names.every((_, i) => valueOf(v, i) === (i === k ? value : valueOf(current, i))),
    );
  function pick(k: number, value: string) {
    const next =
      matchOf(k, value) ??
      item.variants.find((v) => valueOf(v, k) === value && v.inStock) ??
      item.variants.find((v) => valueOf(v, k) === value);
    if (next) onChange(next);
  }
  return (
    <div className="flex flex-col gap-4">
      {names.map((name, k) => (
        <div key={name} className="flex flex-col gap-2">
          <ChoiceHead title={name} />
          <div
            role="radiogroup"
            aria-label={`${name} of ${item.name}`}
            className="flex flex-wrap items-center gap-2"
          >
            {/* In the order the shop listed its variants. */}
            {[...new Set(item.variants.map((v) => valueOf(v, k)))].map((value) => {
              const selected = valueOf(current, k) === value;
              const match = matchOf(k, value);
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pick(k, value)}
                  className={cn(
                    'min-h-10 rounded-full border px-3.5 text-sm font-medium',
                    selected ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line',
                    !match
                      ? 'text-muted border-dashed'
                      : !match.inStock && 'text-muted line-through',
                  )}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
