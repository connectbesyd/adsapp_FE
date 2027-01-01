'use client';

import { type Item, ITEM_EXTRA_LIMITS, type ItemExtra } from '@adsapp/shared';
import { Button, Field, FieldError, IconButton, Img, Input, SearchSelect } from '@adsapp/ui';
import { ListPlus, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Package } from '@/components/solid-icons';
import { useDebounced } from '@/components/place-search';
import { plural, rupees } from '@/lib/format';

/** One group in the form, e.g. "Choose your sides", up to 4 of these items. */
export interface ExtraGroupValues {
  name: string;
  /** How many a customer can pick; ITEM_EXTRA_LIMITS.CHOICES = as many as they like. */
  max: number;
  choices: ItemExtra[];
}

const ANY = ITEM_EXTRA_LIMITS.CHOICES;
/** Results shown per search. */
const RESULTS = 8;
const keyOf = (e: Pick<ItemExtra, 'itemId' | 'variantId'>) => `${e.itemId}/${e.variantId ?? ''}`;

/** An item as the extras it can be: itself, or one per size. */
function asExtras(item: Item): ItemExtra[] {
  const base = { itemId: item.id, name: item.name, photoUrl: item.photo?.sizes.sm ?? null };
  const open = item.inStock && !item.isHidden;
  if (item.variants.length === 0)
    return [
      {
        ...base,
        variantId: null,
        variantLabel: null,
        price: item.offerPrice ?? item.price,
        available: open,
      },
    ];
  return item.variants.map((v) => ({
    ...base,
    variantId: v.id,
    variantLabel: v.label,
    price: v.offerPrice ?? v.price,
    available: open && v.inStock,
  }));
}

/**
 * "Extras" in the item form (S-06, 30 Dec 2026): what customers can add to this item in one
 * tap, in up to 4 groups. Every extra is another item of the shop, so it keeps its own price
 * and stock; changing them there changes them here.
 */
export function ExtrasEditor({
  groups,
  onChange,
  itemId,
  searchItems,
  errorOf,
  error,
}: {
  groups: ExtraGroupValues[];
  onChange: (next: ExtraGroupValues[]) => void;
  /** The item being edited: it can't be its own extra. */
  itemId: string | null;
  /** The shop's items by name; empty = the first ones. */
  searchItems: (q: string) => Promise<Item[]>;
  errorOf: (group: number, field: 'name' | 'choices') => string | undefined;
  error?: string;
}) {
  /** The group whose item search is open. */
  const [adding, setAdding] = useState<number | null>(null);
  const used = new Set(groups.flatMap((g) => g.choices.map(keyOf)));
  const patch = (n: number, p: Partial<ExtraGroupValues>) =>
    onChange(groups.map((g, i) => (i === n ? { ...g, ...p } : g)));

  return (
    <fieldset className="border-line flex min-w-0 flex-col gap-3 rounded-[16px] border p-4">
      <legend className="flex items-center gap-2 px-1 text-sm font-bold">
        Extras{' '}
        <span className="bg-canvas text-muted rounded-md px-1.5 py-px text-[11px] font-semibold">
          Optional
        </span>
      </legend>
      <p className="text-muted text-xs font-medium">
        Offer your other items with this one, e.g. &quot;Choose your sides&quot; with fries and a
        drink. Customers tick them when they add this item. Each keeps its own price.
      </p>

      {groups.map((g, n) => (
        // Groups have no id until saved; removing one closes the search, so the index is safe.
        <div key={n} className="rounded-field bg-subtle flex flex-col gap-3 p-3">
          <div className="flex items-end gap-2">
            <Field
              label={`Group ${n + 1} name`}
              required
              className="min-w-0 flex-1"
              error={errorOf(n, 'name')}
            >
              {(p) => (
                <Input
                  {...p}
                  icon={<ListPlus />}
                  maxLength={ITEM_EXTRA_LIMITS.NAME_MAX}
                  placeholder="Choose your sides"
                  value={g.name}
                  onChange={(e) => patch(n, { name: e.target.value })}
                />
              )}
            </Field>
            <IconButton
              label={`Remove group ${g.name.trim() || n + 1}`}
              tone="outline"
              className="mb-1 size-11"
              onClick={() => {
                setAdding(null);
                onChange(groups.filter((_, i) => i !== n));
              }}
            >
              <Trash2 className="size-4" />
            </IconButton>
          </div>
          <Field label="Customers can pick">
            {(p) => (
              <SearchSelect
                {...p}
                searchable={false}
                value={String(g.max)}
                onChange={(v) => patch(n, { max: Number(v) })}
                options={[
                  { value: String(ANY), label: 'As many as they like' },
                  ...Array.from({ length: ANY - 1 }, (_, i) => ({
                    value: String(i + 1),
                    label: i === 0 ? 'Only 1' : `Up to ${i + 1}`,
                  })),
                ]}
              />
            )}
          </Field>

          {g.choices.length > 0 && (
            <ul className="border-line divide-line bg-surface divide-y rounded-[12px] border">
              {g.choices.map((c) => (
                <li key={keyOf(c)} className="flex items-center gap-2 py-1 pr-1 pl-3">
                  <ExtraLine extra={c} />
                  <IconButton
                    label={`Remove ${labelOf(c)}`}
                    tone="grey"
                    size="sm"
                    onClick={() =>
                      patch(n, { choices: g.choices.filter((x) => keyOf(x) !== keyOf(c)) })
                    }
                  >
                    <X className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          {errorOf(n, 'choices') && <FieldError>{errorOf(n, 'choices')}</FieldError>}

          {adding === n ? (
            <ItemSearch
              searchItems={searchItems}
              hide={(e) => e.itemId === itemId || used.has(keyOf(e))}
              full={g.choices.length >= ITEM_EXTRA_LIMITS.CHOICES}
              onPick={(e) => patch(n, { choices: [...g.choices, e] })}
              onClose={() => setAdding(null)}
            />
          ) : (
            g.choices.length < ITEM_EXTRA_LIMITS.CHOICES && (
              <Button
                variant="soft"
                size="sm"
                className="self-start"
                leftIcon={<Plus className="size-4" />}
                onClick={() => setAdding(n)}
              >
                Add items
              </Button>
            )
          )}
        </div>
      ))}
      {error && <FieldError>{error}</FieldError>}

      {groups.length < ITEM_EXTRA_LIMITS.GROUPS && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          leftIcon={<Plus className="size-4" />}
          onClick={() => {
            onChange([...groups, { name: '', max: ANY, choices: [] }]);
            setAdding(groups.length);
          }}
        >
          {groups.length === 0 ? 'Add extras' : 'Add another group'}
        </Button>
      )}
    </fieldset>
  );
}

const labelOf = (e: ItemExtra) => (e.variantLabel ? `${e.name} ${e.variantLabel}` : e.name);

function ExtraLine({ extra }: { extra: ItemExtra }) {
  return (
    <>
      {extra.photoUrl ? (
        <Img src={extra.photoUrl} alt="" className="size-8 shrink-0 rounded-[8px] object-cover" />
      ) : (
        <span className="bg-canvas text-muted flex size-8 shrink-0 items-center justify-center rounded-[8px]">
          <Package className="size-4" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1 text-sm font-medium break-words">
        {extra.name}
        {extra.variantLabel && <span className="text-muted"> · {extra.variantLabel}</span>}
        {!extra.available && (
          <span className="text-warning block text-xs">Hidden or out of stock: not shown</span>
        )}
      </span>
      <span className="shrink-0 text-sm font-semibold">{rupees(extra.price)}</span>
    </>
  );
}

/** Finds the shop's items by name; each tap adds one to the group. */
function ItemSearch({
  searchItems,
  hide,
  full,
  onPick,
  onClose,
}: {
  searchItems: (q: string) => Promise<Item[]>;
  hide: (e: ItemExtra) => boolean;
  full: boolean;
  onPick: (e: ItemExtra) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const q = useDebounced(text.trim());
  const [found, setFound] = useState<{ q: string; items: Item[] | null } | null>(null);
  useEffect(() => {
    let current = true;
    searchItems(q).then(
      (items) => current && setFound({ q, items }),
      () => current && setFound({ q, items: null }),
    );
    return () => {
      current = false;
    };
    // `searchItems` is a new function on every render of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const results = (found?.items ?? []).flatMap(asExtras).filter((e) => !hide(e));

  return (
    <div className="border-line bg-surface flex flex-col gap-2 rounded-[12px] border p-2">
      <Input
        autoFocus
        type="search"
        icon={<Search />}
        aria-label="Search your items"
        placeholder="Search your items"
        value={text}
        maxLength={100}
        onChange={(e) => setText(e.target.value)}
        // Enter would save the whole item.
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      {full ? (
        <p className="text-muted px-1 py-2 text-sm">
          A group holds {ITEM_EXTRA_LIMITS.CHOICES} items at most.
        </p>
      ) : found?.items === null ? (
        <p role="alert" className="text-danger px-1 py-2 text-sm">
          Couldn&apos;t load your items. Type again to retry.
        </p>
      ) : !found ? (
        <p className="text-muted px-1 py-2 text-sm">Loading…</p>
      ) : results.length === 0 ? (
        <p className="text-muted px-1 py-2 text-sm">
          {found.q ? 'No other item with that name.' : 'No other items yet. Add them first.'}
        </p>
      ) : (
        <ul className="flex flex-col">
          {results.slice(0, RESULTS).map((e) => (
            <li key={keyOf(e)}>
              <button
                type="button"
                className="hover:bg-canvas flex min-h-11 w-full items-center gap-2 rounded-[10px] px-1.5 py-1 text-left"
                aria-label={`Add ${labelOf(e)}`}
                onClick={() => onPick(e)}
              >
                <ExtraLine extra={e} />
                <Plus className="text-primary-ink size-4 shrink-0" strokeWidth={2.5} aria-hidden />
              </button>
            </li>
          ))}
          {results.length > RESULTS && (
            <li className="text-muted px-1.5 py-1 text-xs">
              {plural(results.length - RESULTS, 'more item')}. Type a name to find them.
            </li>
          )}
        </ul>
      )}
      <Button variant="ghost" size="sm" className="self-end" onClick={onClose}>
        Done
      </Button>
    </div>
  );
}
