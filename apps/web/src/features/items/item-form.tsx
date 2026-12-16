'use client';

import { type Item, ITEM_VARIANT_LIMITS, itemInputSchema, type ItemInput } from '@adsapp/shared';
import { Button, Checkbox, Field, IconButton, Input, PrefixInput, Textarea } from '@adsapp/ui';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { applyServerError } from '@/lib/forms';
import { useUnsavedChangesWarning } from '@/lib/use-unsaved-changes';

interface SizeValues {
  /** Kept for an existing size, so carts that hold it stay valid. */
  variantId: string | null;
  label: string;
  price: string;
  offerPrice: string;
  inStock: boolean;
}

interface ItemFormValues {
  name: string;
  description: string;
  category: string;
  price: string;
  offerPrice: string;
  inStock: boolean;
  isHidden: boolean;
  variants: SizeValues[];
}

const rupeesText = (paise: number | null) => (paise == null ? '' : String(paise / 100));
const paise = (s: string) => (s.trim() === '' ? null : Math.round(Number(s) * 100));

/**
 * Add or edit one store item (S-06). Sizes (decided 14 Dec 2026): up to 10,
 * e.g. tea powder 2 kg / 4 kg / 5 kg, each with its own price, offer price
 * and stock; with sizes the item has no price of its own (the server shows
 * the cheapest as "from ₹X"). The shared schema checks the form for quick
 * feedback; the server checks again and its errors land on the fields.
 */
export function ItemForm({
  item,
  upload,
  onSubmit,
  onDirtyChange,
}: {
  item: Item | null;
  upload: (f: File, p: (n: number) => void) => Promise<string>;
  onSubmit: (v: ItemInput) => Promise<void>;
  /** Unsaved edits or not, so the sheet can ask before closing. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [photo, setPhoto] = useState<UploadedImage | null>(item?.photo ?? null);
  const form = useForm<ItemFormValues>({
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
      category: item?.category ?? '',
      price: item && item.variants.length === 0 ? rupeesText(item.price) : '',
      offerPrice: item && item.variants.length === 0 ? rupeesText(item.offerPrice) : '',
      inStock: item?.inStock ?? true,
      isHidden: item?.isHidden ?? false,
      variants: (item?.variants ?? []).map((v) => ({
        variantId: v.id,
        label: v.label,
        price: rupeesText(v.price),
        offerPrice: rupeesText(v.offerPrice),
        inStock: v.inStock,
      })),
    },
  });
  const { register, handleSubmit, formState, setError, control } = form;
  const dirty = formState.isDirty || (photo?.key ?? null) !== (item?.photo?.key ?? null);
  useUnsavedChangesWarning(dirty);
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);
  const sizes = useFieldArray({ control, name: 'variants' });
  const hasSizes = sizes.fields.length > 0;
  const sizeError = (n: number, f: keyof SizeValues) => formState.errors.variants?.[n]?.[f]?.message;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      // An error on `variants` or `variants.N` (not registered inputs) would
      // block handleSubmit until cleared, so every submit starts clean.
      onSubmit={(e) => {
        form.clearErrors();
        void handleSubmit(async (v) => {
        const body: ItemInput = {
          name: v.name,
          description: v.description || null,
          category: v.category || null,
          price: v.variants.length ? null : paise(v.price),
          offerPrice: v.variants.length ? null : paise(v.offerPrice),
          inStock: v.inStock,
          isHidden: v.isHidden,
          photo: photo?.key ?? null,
          variants: v.variants.map((s) => ({
            ...(s.variantId && { id: s.variantId }),
            label: s.label,
            price: paise(s.price) ?? 0,
            offerPrice: paise(s.offerPrice),
            inStock: s.inStock,
          })),
        };
        const r = itemInputSchema.safeParse(body);
        if (!r.success) {
          for (const i of r.error.issues) {
            const path = i.path.join('.');
            const known = path === 'price' || path === 'offerPrice' || path === 'name' || path.startsWith('variants');
            setError((known ? path : 'root.server') as keyof ItemFormValues, {
              message: path === 'price' ? 'Enter a price, or add sizes' : i.message,
            });
          }
          return;
        }
        try {
          await onSubmit(body);
        } catch (err) {
          applyServerError(form, err);
        }
        })(e);
      }}
    >
      <ImageField label="Photo (optional)" value={photo} onChange={setPhoto} upload={upload} className="max-w-40" />
      <Field label="Name" required error={formState.errors.name?.message}>
        {(p) => <Input {...p} maxLength={100} {...register('name')} />}
      </Field>
      {!hasSizes && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price" required error={formState.errors.price?.message}>
            {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" {...register('price')} />}
          </Field>
          <Field label="Offer price" hint="Lists it first" error={formState.errors.offerPrice?.message}>
            {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" {...register('offerPrice')} />}
          </Field>
        </div>
      )}

      <fieldset className="flex flex-col gap-3 rounded-card border border-line p-3">
        <legend className="px-1 text-sm font-semibold">Sizes (optional)</legend>
        <p className="text-sm text-muted">
          Sell it in sizes or quantities, each with its own price, e.g. 2 kg, 5 kg or 500 ml. Customers pick one.
        </p>
        {sizes.fields.map((f, n) => (
          <div key={f.id} className="flex flex-col gap-2 border-t border-line pt-3 first-of-type:border-t-0 first-of-type:pt-0">
            <div className="flex items-end gap-2">
              <Field label="Size" required className="flex-1" error={sizeError(n, 'label')}>
                {(p) => <Input {...p} maxLength={ITEM_VARIANT_LIMITS.LABEL_MAX} placeholder="2 kg" {...register(`variants.${n}.label`)} />}
              </Field>
              <IconButton label={`Remove size ${n + 1}`} onClick={() => sizes.remove(n)}>
                <Trash2 className="size-4" />
              </IconButton>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Price" required error={sizeError(n, 'price')}>
                {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" {...register(`variants.${n}.price`)} />}
              </Field>
              <Field label="Offer price" error={sizeError(n, 'offerPrice')}>
                {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" {...register(`variants.${n}.offerPrice`)} />}
              </Field>
            </div>
            <Checkbox label="This size is in stock" {...register(`variants.${n}.inStock`)} />
          </div>
        ))}
        {(formState.errors.variants?.message ?? formState.errors.variants?.root?.message) && (
          <p role="alert" className="text-sm text-danger">
            {formState.errors.variants?.message ?? formState.errors.variants?.root?.message}
          </p>
        )}
        {sizes.fields.length < ITEM_VARIANT_LIMITS.MAX && (
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            leftIcon={<Plus className="size-4" />}
            onClick={() => sizes.append({ variantId: null, label: '', price: '', offerPrice: '', inStock: true })}
          >
            Add a size
          </Button>
        )}
      </fieldset>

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
