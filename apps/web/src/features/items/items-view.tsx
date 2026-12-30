'use client';

import { errorMessage } from '@adsapp/api';
import {
  type ImportItemsInput,
  type Item,
  type ItemInput,
  type ItemQuickUpdate,
} from '@adsapp/shared';
import { Button, Card, cn, EmptyState, Notice, SearchInput, Sheet } from '@adsapp/ui';
import { Info, Plus, Upload } from 'lucide-react';
import { Package } from '@/components/solid-icons';
import { PackagesLink } from '@/components/web-only';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { LEAVE_MESSAGE } from '@/lib/use-unsaved-changes';
import { ImportSheet } from './import-sheet';
import { ItemForm } from './item-form';
import { ItemRows } from './item-rows';

/**
 * Store items (S-06, S-07): only for shops that take orders. When
 * `itemsEnabled` is false they are read-only and hidden from customers.
 * 22 Dec 2026 design: search and category chips (filtered on the server),
 * an "Available" switch per item, Edit and a ⋯ menu to hide an item.
 */
export function ItemsView({
  items,
  itemsEnabled,
  isOwner,
  upload,
  onSave,
  onQuick,
  onImport,
  total,
  limit,
  categories,
  search,
  onSearch,
  category,
  onCategory,
  fetching = false,
  more,
}: {
  items: Item[];
  itemsEnabled: boolean;
  /** Every item of the shop, whatever the filter. */
  total: number;
  limit: number;
  /** The shop's categories with their item counts, for the chips. */
  categories: { name: string; count: number }[];
  search: string;
  onSearch: (q: string) => void;
  /** The chosen category chip; null = All. */
  category: string | null;
  onCategory: (c: string | null) => void;
  /** A new search is loading; the last list stays on screen meanwhile. */
  fetching?: boolean;
  more: { hasMore: boolean; loading: boolean; onLoad: () => void };
  isOwner: boolean;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  onSave: (v: ItemInput, id: string | null) => Promise<void>;
  onQuick: (id: string, v: ItemQuickUpdate) => Promise<void>;
  onImport: (v: ImportItemsInput) => Promise<number>;
}) {
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  // Switches move at once: each remembers the value it started from, and the list's own value
  // takes over as soon as it differs from that (the save came back), or at once on an error.
  const [stock, setStock] = useState<ReadonlyMap<string, { value: boolean; from: boolean }>>(
    new Map(),
  );
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  // The item sheet asks before closing (X, Esc, outside tap) over unsaved edits.
  const itemDirty = useRef(false);
  const closeItem = () => {
    if (itemDirty.current && !window.confirm(LEAVE_MESSAGE)) return;
    itemDirty.current = false;
    setEditing(null);
  };

  async function quick(item: Item, v: ItemQuickUpdate, done?: string) {
    setBusy((s) => new Set(s).add(item.id));
    if (v.inStock !== undefined) {
      const value = v.inStock;
      setStock((m) => new Map(m).set(item.id, { value, from: item.inStock }));
    }
    try {
      await onQuick(item.id, v);
      if (done) toast.success(done);
    } catch (e) {
      setStock((m) => {
        const left = new Map(m);
        left.delete(item.id);
        return left;
      });
      toast.error(errorMessage(e));
    } finally {
      setBusy((s) => {
        const left = new Set(s);
        left.delete(item.id);
        return left;
      });
    }
  }

  const count = limit > 0 ? `${total} of ${limit} items` : `${total} items`;
  const filtered = search.trim() !== '' || category !== null;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title="Items"
        subtitle={
          <>
            {count}
            <span className="max-sm:hidden"> · for home delivery</span>
          </>
        }
        actions={
          itemsEnabled && (
            <>
              <Button
                variant="outline"
                className="max-sm:hidden"
                leftIcon={<Upload className="size-4" />}
                onClick={() => setImporting(true)}
              >
                Import CSV
              </Button>
              <Button leftIcon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
                <span className="sm:hidden">Add</span>
                <span className="max-sm:hidden">Add item</span>
              </Button>
            </>
          )
        }
      />
      {!itemsEnabled && (
        <Notice
          tone="warning"
          title="Items are for shops that take home-delivery orders"
          action={
            isOwner && (
              <PackagesLink className="font-semibold underline">
                See packages with Delivery
              </PackagesLink>
            )
          }
        >
          Your items are kept but hidden from customers and can&apos;t be edited until delivery is
          on. Describe items in your offers instead.
        </Notice>
      )}
      {total > 0 && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            onClear={() => onSearch('')}
            placeholder="Search items"
            aria-label="Search items"
            className="md:flex-1"
          />
          {categories.length > 0 && (
            <div
              role="group"
              aria-label="Category"
              className="-mx-1 flex [scrollbar-width:none] gap-2 overflow-x-auto px-1 md:max-w-[60%]"
            >
              <CategoryChip
                label="All"
                count={total}
                selected={category === null}
                onClick={() => onCategory(null)}
              />
              {categories.map((c) => (
                <CategoryChip
                  key={c.name}
                  label={c.name}
                  count={c.count}
                  selected={category === c.name}
                  onClick={() => onCategory(c.name)}
                />
              ))}
            </div>
          )}
        </div>
      )}
      {total === 0 ? (
        <Card>
          <EmptyState
            icon={<Package className="size-6" />}
            title="No items yet"
            body={itemsEnabled ? 'Add items one by one, or import a CSV file.' : undefined}
          />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Package className="size-6" />}
            title="No items match"
            body="Try another word or category."
            action={
              filtered && (
                <Button
                  variant="outline"
                  onClick={() => {
                    onSearch('');
                    onCategory(null);
                  }}
                >
                  Show all items
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className={cn('transition-opacity', fetching && 'opacity-60')} aria-busy={fetching}>
          <ItemRows
            items={items}
            editable={itemsEnabled}
            stock={stock}
            busy={busy}
            onStock={(i, v) => void quick(i, { inStock: v })}
            onHidden={(i, v) =>
              void quick(i, { isHidden: v }, v ? 'Hidden from customers' : 'Showing to customers')
            }
            onEdit={setEditing}
          />
        </div>
      )}
      {more.hasMore && (
        <Button
          variant="outline"
          className="self-center"
          loading={more.loading}
          onClick={more.onLoad}
        >
          Load more items
        </Button>
      )}
      {itemsEnabled && total > 0 && (
        <p className="text-muted flex gap-2 text-sm">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Items on offer show first to customers. Turn an item off when it&apos;s out of stock; it
          stays here and you can turn it back on.
        </p>
      )}
      <Sheet
        open={editing !== null}
        onClose={closeItem}
        title={editing === 'new' ? 'Add item' : 'Edit item'}
      >
        {editing && (
          <ItemForm
            item={editing === 'new' ? null : editing}
            upload={upload}
            onDirtyChange={(d) => {
              itemDirty.current = d;
            }}
            onSubmit={async (v) => {
              await onSave(v, editing === 'new' ? null : editing.id);
              itemDirty.current = false;
              setEditing(null);
            }}
          />
        )}
      </Sheet>
      {importing && <ImportSheet onImport={onImport} onClose={() => setImporting(false)} />}
    </div>
  );
}

/** "Natural Foods 2": a filter chip with its count in a small bubble. */
function CategoryChip({
  label,
  count,
  selected,
  onClick,
}: {
  label: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${label}, ${count === 1 ? '1 item' : `${count} items`}`}
      onClick={onClick}
      className={cn(
        'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors',
        selected
          ? 'border-ink bg-ink text-surface'
          : 'border-line bg-surface text-ink hover:bg-subtle',
      )}
    >
      {label}
      <span
        className={cn(
          'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold',
          selected ? 'bg-surface/20' : 'bg-canvas',
        )}
      >
        {count}
      </span>
    </button>
  );
}
