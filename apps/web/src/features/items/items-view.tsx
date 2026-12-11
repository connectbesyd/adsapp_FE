'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type ImportItemsInput, type Item, itemInputSchema, type ItemInput } from '@adsapp/shared';
import { Badge, Button, Card, Checkbox, EmptyState, Field, Img, Input, Notice, PrefixInput, Sheet, Textarea } from '@adsapp/ui';
import { Download, Package, Pencil, Plus, Upload } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { plural, rupees } from '@/lib/format';
import { CSV_HEADER, parseItemsCsv } from './csv';

/**
 * Store items (S-06, S-07): only for shops that take orders. When
 * `itemsEnabled` is false they are read-only and hidden from customers.
 */
export function ItemsView({
  items,
  itemsEnabled,
  isOwner,
  upload,
  onSave,
  onImport,
  total,
  limit,
  more,
}: {
  items: Item[];
  itemsEnabled: boolean;
  total: number;
  limit: number;
  more: { hasMore: boolean; loading: boolean; onLoad: () => void };
  isOwner: boolean;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  onSave: (v: ItemInput, id: string | null) => Promise<void>;
  onImport: (v: ImportItemsInput) => Promise<number>;
}) {
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const [importing, setImporting] = useState(false);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Items"
        subtitle={`What customers can order for home delivery. Offer items show first.${total > 0 ? ` ${total} of up to ${limit} items.` : ''}`}
        actions={
          itemsEnabled && (
            <>
              <Button variant="outline" leftIcon={<Upload className="size-4" />} onClick={() => setImporting(true)}>
                Import CSV
              </Button>
              <Button leftIcon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
                Add item
              </Button>
            </>
          )
        }
      />
      {!itemsEnabled && (
        <Notice
          tone="warning"
          title="Items are for shops that take home-delivery orders"
          action={isOwner && <Link href="/shop/billing" className="font-semibold underline">See packages with Delivery</Link>}
        >
          Your items are kept but hidden from customers and can't be edited until delivery is on. Describe items in your offers instead.
        </Notice>
      )}
      {items.length === 0 ? (
        <Card>
          <EmptyState icon={<Package className="size-6" />} title="No items yet" body={itemsEnabled ? 'Add items one by one, or import a CSV file.' : undefined} />
        </Card>
      ) : (
        <Card className="flex flex-col divide-y divide-line">
          {items.map((i) => (
            <div key={i.id} className="flex items-center gap-3 p-3 sm:p-4">
              {i.photo ? (
                <Img src={i.photo.sizes.sm} alt="" className="size-14 rounded-[8px] object-cover" />
              ) : (
                <span className="flex size-14 items-center justify-center rounded-[8px] bg-canvas text-muted">
                  <Package className="size-5" aria-hidden />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <span className="line-clamp-2 break-words">{i.name}</span>
                  {i.isOfferItem && <Badge tone="success">{i.discountPercent}% off</Badge>}
                  {i.isHidden && <Badge tone="neutral">Hidden</Badge>}
                  {!i.inStock && <Badge tone="warning">Out of stock</Badge>}
                </p>
                <p className="text-sm text-muted">
                  {i.category ?? 'No category'} · {i.offerPrice != null ? <><strong className="text-ink">{rupees(i.offerPrice)}</strong> <s>{rupees(i.price)}</s></> : rupees(i.price)}
                </p>
              </div>
              {itemsEnabled && (
                <Button variant="ghost" size="sm" leftIcon={<Pencil className="size-4" />} onClick={() => setEditing(i)}>
                  Edit
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}
      {more.hasMore && (
        <Button variant="outline" className="self-center" loading={more.loading} onClick={more.onLoad}>
          Load more items
        </Button>
      )}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add item' : 'Edit item'}>
        {editing && (
          <ItemForm
            item={editing === 'new' ? null : editing}
            upload={upload}
            onSubmit={async (v) => {
              await onSave(v, editing === 'new' ? null : editing.id);
              setEditing(null);
            }}
          />
        )}
      </Sheet>
      <Sheet open={importing} onClose={() => setImporting(false)} title="Import items from CSV" size="lg">
        <ImportForm onImport={onImport} onDone={() => setImporting(false)} />
      </Sheet>
    </div>
  );
}

interface ItemFormValues {
  name: string;
  description: string;
  category: string;
  price: string;
  offerPrice: string;
  inStock: boolean;
  isHidden: boolean;
}

function ItemForm({ item, upload, onSubmit }: { item: Item | null; upload: (f: File, p: (n: number) => void) => Promise<string>; onSubmit: (v: ItemInput) => Promise<void> }) {
  const [photo, setPhoto] = useState<UploadedImage | null>(item?.photo ?? null);
  const form = useForm<ItemFormValues>({
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
      category: item?.category ?? '',
      price: item ? String(item.price / 100) : '',
      offerPrice: item?.offerPrice != null ? String(item.offerPrice / 100) : '',
      inStock: item?.inStock ?? true,
      isHidden: item?.isHidden ?? false,
    },
  });
  const { register, handleSubmit, formState, setError } = form;
  const paise = (s: string) => (s.trim() === '' ? null : Math.round(Number(s) * 100));

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(async (v) => {
        const body: ItemInput = { name: v.name, description: v.description || null, category: v.category || null, price: paise(v.price) ?? 0, offerPrice: paise(v.offerPrice), inStock: v.inStock, isHidden: v.isHidden, photo: photo?.key ?? null };
        const r = itemInputSchema.safeParse(body);
        if (!r.success) {
          for (const i of r.error.issues) setError((String(i.path[0]) in v ? String(i.path[0]) : 'root.server') as keyof ItemFormValues, { message: i.path[0] === 'price' ? 'Enter a price' : i.message });
          return;
        }
        try {
          await onSubmit(body);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <ImageField label="Photo (optional)" value={photo} onChange={setPhoto} upload={upload} className="max-w-40" />
      <Field label="Name" required error={formState.errors.name?.message}>
        {(p) => <Input {...p} maxLength={100} {...register('name')} />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Price" required error={formState.errors.price?.message}>
          {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" {...register('price')} />}
        </Field>
        <Field label="Offer price" hint="Lists it first" error={formState.errors.offerPrice?.message}>
          {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" {...register('offerPrice')} />}
        </Field>
      </div>
      <Field label="Category (optional)" hint="Your own grouping, e.g. Sarees" error={formState.errors.category?.message}>
        {(p) => <Input {...p} maxLength={50} {...register('category')} />}
      </Field>
      <Field label="Description (optional)" error={formState.errors.description?.message}>
        {(p) => <Textarea {...p} rows={2} maxLength={500} {...register('description')} />}
      </Field>
      <div className="flex flex-wrap gap-x-6">
        <Checkbox label="In stock" {...register('inStock')} />
        <Checkbox label="Hide from customers" {...register('isHidden')} />
      </div>
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>
        Save item
      </Button>
    </form>
  );
}

function ImportForm({ onImport, onDone }: { onImport: (v: ImportItemsInput) => Promise<number>; onDone: () => void }) {
  const [rows, setRows] = useState<ImportItemsInput['items']>([]);
  const [error, setError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Map<number, string>>(new Map());
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<number | null>(null);

  async function read(file: File | undefined) {
    if (!file) return;
    const parsed = parseItemsCsv(await file.text());
    setRows(parsed.rows);
    setError(parsed.error ?? (parsed.rows.length > 200 ? 'Up to 200 items per file. Split it into smaller files.' : null));
    setRowErrors(new Map());
  }

  async function send() {
    setBusy(true);
    setError(null);
    try {
      setAdded(await onImport({ items: rows }));
    } catch (e) {
      if (isApiError(e, 'VALIDATION_FAILED')) {
        const map = new Map<number, string>();
        for (const i of e.issues) {
          const m = /^items\.(\d+)\.?(.*)$/.exec(i.path);
          if (m) map.set(Number(m[1]), `${m[2] || 'row'}: ${i.message}`);
        }
        setRowErrors(map);
        setError(`${map.size} row${map.size === 1 ? ' has' : 's have'} problems. Nothing was added — fix them and import again.`);
      } else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (added !== null) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="text-lg font-semibold">{plural(added, 'item')} added</p>
        <Button onClick={onDone}>Done</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[15px] text-muted">
        One item per row. Columns: <code className="rounded bg-canvas px-1.5 py-0.5 text-sm">{CSV_HEADER}</code>. Prices in rupees. All rows are added, or none.
      </p>
      <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(`${CSV_HEADER}\nCotton kurti,699,499,Kurtis,Size S to XL,yes\n`)}`} download="adsapp-items.csv" className="inline-flex items-center gap-2 self-start text-sm font-semibold text-primary-ink hover:underline">
        <Download className="size-4" aria-hidden /> Download a sample file
      </a>
      <input type="file" accept=".csv,text/csv" onChange={(e) => void read(e.target.files?.[0])} className="text-sm file:mr-3 file:h-10 file:rounded-[10px] file:border-0 file:bg-primary-soft file:px-4 file:font-semibold file:text-primary-ink" />
      {error && <Notice tone="danger">{error}</Notice>}
      {rows.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-card border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-subtle text-left">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Price</th>
                <th className="px-3 py-2">Offer</th>
                <th className="px-3 py-2">Problem</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, n) => (
                <tr key={n} className={rowErrors.has(n) ? 'bg-danger-soft' : 'border-t border-line'}>
                  <td className="px-3 py-1.5 text-muted">{n + 1}</td>
                  <td className="px-3 py-1.5">{r.name}</td>
                  <td className="px-3 py-1.5">{Number.isFinite(r.price) ? rupees(r.price) : '?'}</td>
                  <td className="px-3 py-1.5">{r.offerPrice != null && Number.isFinite(r.offerPrice) ? rupees(r.offerPrice) : '—'}</td>
                  <td className="px-3 py-1.5 text-danger">{rowErrors.get(n) ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Button size="lg" disabled={rows.length === 0 || rows.length > 200} loading={busy} onClick={() => void send()}>
        Import {rows.length ? plural(rows.length, 'item') : 'items'}
      </Button>
    </div>
  );
}
