'use client';

import { type Item, ITEM_VARIANT_LIMITS, itemInputSchema, type ItemInput } from '@adsapp/shared';
import {
  Button,
  Checkbox,
  Field,
  FieldError,
  IconButton,
  Input,
  OptionList,
  PrefixInput,
  Textarea,
} from '@adsapp/ui';
import { AlignLeft, Layers, ListIcon, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Package, Tag } from '@/components/solid-icons';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { applyServerError } from '@/lib/forms';
import { type ExtraGroupValues, ExtrasEditor } from './extras-editor';
import { plural } from '@/lib/format';
import { useUnsavedChangesWarning } from '@/lib/use-unsaved-changes';

interface VariantValues {
  /** Kept for an existing variant, so carts that hold it stay valid. */
  variantId: string | null;
  /** One value per option name, e.g. ["1 kg", "Chocolate"]. */
  options: string[];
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
  /** 0 to 2 option names, e.g. ["Size", "Flavour"]. */
  optionNames: string[];
  variants: VariantValues[];
  extraGroups: ExtraGroupValues[];
}

const rupeesText = (paise: number | null) => (paise == null ? '' : String(paise / 100));
const paise = (s: string) => (s.trim() === '' ? null : Math.round(Number(s) * 100));
/** "500 g, 1 kg" → ["500 g", "1 kg"], blanks and repeats (case ignored) dropped. */
const splitValues = (text: string) => {
  const seen = new Set<string>();
  return text
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v && !seen.has(v.toLowerCase()) && seen.add(v.toLowerCase()));
};
/** The first message in an error or a list of errors (react-hook-form nests them). */
function firstMessage(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  if ('message' in error && typeof error.message === 'string' && error.message)
    return error.message;
  for (const [key, value] of Object.entries(error)) {
    const message = key === 'ref' ? undefined : firstMessage(value);
    if (message) return message;
  }
  return undefined;
}
const comboKey = (options: readonly string[]) =>
  options.map((o) => o.trim().toLowerCase()).join('\u0000');
/** Every combination of the value lists, first list slowest. */
const combinations = (lists: readonly string[][]): string[][] =>
  lists.reduce<string[][]>((acc, list) => acc.flatMap((c) => list.map((v) => [...c, v])), [[]]);
const blankVariant = (options: string[]): VariantValues => ({
  variantId: null,
  options,
  price: '',
  offerPrice: '',
  inStock: true,
});

/**
 * Add or edit one store item (S-06). Variants (sizes decided 14 Dec 2026, two
 * options 16 Dec 2026): the owner names up to 2 options (e.g. Size and
 * Flavour) and lists the combinations they sell, up to 30, each with its own
 * price, offer price and stock ("1 kg · Chocolate"). Typing each option's
 * values and tapping "Add combinations" fills in the rows; rows can be edited
 * or removed one by one. With variants the item has no price of its own (the
 * server shows the cheapest as "from ₹X"). The shared schema checks the form
 * for quick feedback; the server checks again and its errors land on the fields.
 * "Extras" are other items offered with this one (30 Dec 2026, ExtrasEditor).
 */
export function ItemForm({
  item,
  upload,
  onSubmit,
  searchItems,
  onDirtyChange,
}: {
  item: Item | null;
  upload: (f: File, p: (n: number) => void) => Promise<string>;
  onSubmit: (v: ItemInput) => Promise<void>;
  /** The shop's items by name, to pick extras from; empty = the first ones. */
  searchItems: (q: string) => Promise<Item[]>;
  /** Unsaved edits or not, so the sheet can ask before closing. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [photo, setPhoto] = useState<UploadedImage | null>(item?.photo ?? null);
  const hadVariants = !!item && item.variants.length > 0;
  // Items saved before option names existed are sizes.
  const startNames = hadVariants ? (item.optionNames.length ? item.optionNames : ['Size']) : [];
  const form = useForm<ItemFormValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
      category: item?.category ?? '',
      price: item && !hadVariants ? rupeesText(item.price) : '',
      offerPrice: item && !hadVariants ? rupeesText(item.offerPrice) : '',
      inStock: item?.inStock ?? true,
      isHidden: item?.isHidden ?? false,
      optionNames: startNames,
      variants: (item?.variants ?? []).map((v) => ({
        variantId: v.id,
        options: v.options.length === startNames.length ? v.options : [v.label],
        price: rupeesText(v.price),
        offerPrice: rupeesText(v.offerPrice),
        inStock: v.inStock,
      })),
      extraGroups: (item?.extraGroups ?? []).map(({ name, max, choices }) => ({
        name,
        max,
        choices,
      })),
    },
  });
  const { register, handleSubmit, formState, setError, control, setValue, getValues } = form;
  const dirty = formState.isDirty || (photo?.key ?? null) !== (item?.photo?.key ?? null);
  useUnsavedChangesWarning(dirty);
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);
  const rows = useFieldArray({ control, name: 'variants' });
  const optionNames = useWatch({ control, name: 'optionNames' });
  const extraGroups = useWatch({ control, name: 'extraGroups' });
  const hasOptions = optionNames.length > 0;
  /** What the owner typed in each option's "values" box, e.g. "500 g, 1 kg". */
  const [valueText, setValueText] = useState<string[]>(() =>
    startNames.map((_, k) =>
      [...new Set((item?.variants ?? []).map((v) => v.options[k] ?? v.label))].join(', '),
    ),
  );
  const [comboNote, setComboNote] = useState<string | null>(null);
  const errors = formState.errors;
  const rowError = (n: number, f: 'price' | 'offerPrice') => errors.variants?.[n]?.[f]?.message;
  const valueError = (n: number, k: number) => errors.variants?.[n]?.options?.[k]?.message;
  const comboError = (n: number) =>
    errors.variants?.[n]?.options?.message ?? errors.variants?.[n]?.options?.root?.message;
  const nameLabel = (k: number) => optionNames[k]?.trim() || `Option ${k + 1}`;

  /** Adds an option (the first one starts the variant list). */
  function addOption() {
    const names = getValues('optionNames');
    if (names.length >= ITEM_VARIANT_LIMITS.OPTIONS_MAX) return;
    setValue('optionNames', [...names, names.length === 0 ? 'Size' : ''], { shouldDirty: true });
    setValueText((t) => [...t, '']);
    rows.replace(getValues('variants').map((v) => ({ ...v, options: [...v.options, ''] })));
    setComboNote(null);
  }

  /** Removes option `k` and its value from every row; removing the last one clears the variants. */
  function removeOption(k: number) {
    const names = getValues('optionNames').filter((_, i) => i !== k);
    setValue('optionNames', names, { shouldDirty: true });
    setValueText((t) => t.filter((_, i) => i !== k));
    rows.replace(
      names.length === 0
        ? []
        : getValues('variants').map((v) => ({
            ...v,
            options: v.options.filter((_, i) => i !== k),
          })),
    );
    setComboNote(null);
  }

  /** Adds a row for every combination of the typed values that isn't listed yet. */
  function addCombinations() {
    const lists = getValues('optionNames').map((_, k) => splitValues(valueText[k] ?? ''));
    const missing = lists.findIndex((l) => l.length === 0);
    if (missing >= 0) {
      setComboNote(`Type the values for ${nameLabel(missing)} first, separated by commas.`);
      return;
    }
    const current = getValues('variants');
    const have = new Set(current.map((v) => comboKey(v.options)));
    const fresh = combinations(lists).filter((c) => !have.has(comboKey(c)));
    const room = ITEM_VARIANT_LIMITS.MAX - current.length;
    if (fresh.length === 0) {
      setComboNote('All of these combinations are already listed.');
      return;
    }
    // Rows left blank by "Add a row" are filled first.
    const blanks = current.filter((v) => v.options.every((o) => !o.trim()) && !v.variantId).length;
    const kept = current.filter((v) => !(v.options.every((o) => !o.trim()) && !v.variantId));
    const added = fresh.slice(0, room + blanks);
    rows.replace([...kept, ...added.map(blankVariant)]);
    setComboNote(
      added.length < fresh.length
        ? `Added ${added.length}. An item can have at most ${ITEM_VARIANT_LIMITS.MAX} variants, so ${fresh.length - added.length} were left out.`
        : `Added ${plural(added.length, 'combination')}. Set their prices, and remove any you don't sell.`,
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      // An error on `variants` or `variants.N` (not registered inputs) would
      // block handleSubmit until cleared, so every submit starts clean.
      onSubmit={(e) => {
        form.clearErrors();
        void handleSubmit(async (v) => {
          const withVariants = v.optionNames.length > 0 && v.variants.length > 0;
          const body: ItemInput = {
            name: v.name,
            description: v.description || null,
            category: v.category || null,
            price: withVariants ? null : paise(v.price),
            offerPrice: withVariants ? null : paise(v.offerPrice),
            inStock: v.inStock,
            isHidden: v.isHidden,
            photo: photo?.key ?? null,
            optionNames: withVariants ? v.optionNames : [],
            variants: withVariants
              ? v.variants.map((s) => ({
                  ...(s.variantId && { id: s.variantId }),
                  options: s.options,
                  price: paise(s.price) ?? 0,
                  offerPrice: paise(s.offerPrice),
                  inStock: s.inStock,
                }))
              : [],
            extraGroups: v.extraGroups.map((g) => ({
              name: g.name,
              max: g.max,
              choices: g.choices.map((c) => ({ itemId: c.itemId, variantId: c.variantId })),
            })),
          };
          if (v.optionNames.length > 0 && v.variants.length === 0) {
            setError('variants', {
              message: 'Add at least one combination, or remove the options',
            });
            return;
          }
          const r = itemInputSchema.safeParse(body);
          if (!r.success) {
            for (const i of r.error.issues) {
              const path = i.path.join('.');
              const known =
                path === 'price' ||
                path === 'offerPrice' ||
                path === 'name' ||
                path.startsWith('variants') ||
                path.startsWith('extraGroups') ||
                path.startsWith('optionNames');
              setError((known ? path : 'root.server') as keyof ItemFormValues, {
                message: path === 'price' ? 'Enter a price, or add options' : i.message,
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
      <ImageField
        label="Photo"
        optional
        value={photo}
        onChange={setPhoto}
        upload={upload}
        className="max-w-40"
      />
      <Field
        label="Name"
        required
        hint="Customers see it on your shop page."
        error={errors.name?.message}
      >
        {(p) => (
          <Input
            {...p}
            icon={<Package />}
            maxLength={100}
            placeholder="Plum cake"
            {...register('name')}
          />
        )}
      </Field>
      {!hasOptions && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price" required error={errors.price?.message}>
            {(p) => (
              <PrefixInput
                {...p}
                prefix="₹"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                {...register('price')}
              />
            )}
          </Field>
          <Field
            label="Offer price"
            optional
            hint="Lists it first"
            error={errors.offerPrice?.message}
          >
            {(p) => (
              <PrefixInput
                {...p}
                prefix="₹"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                {...register('offerPrice')}
              />
            )}
          </Field>
        </div>
      )}

      <fieldset className="border-line flex min-w-0 flex-col gap-3 rounded-[16px] border p-4">
        <legend className="flex items-center gap-2 px-1 text-sm font-bold">
          Options{' '}
          <span className="bg-canvas text-muted rounded-md px-1.5 py-px text-[11px] font-semibold">
            Optional
          </span>
        </legend>
        <p className="text-muted text-xs font-medium">
          Sell it in sizes, flavours, colours or quantities, each with its own price, e.g. 500 g / 1
          kg, or Chocolate / Vanilla. Customers pick one.
        </p>

        {optionNames.map((_, k) => (
          <div key={k} className="rounded-field bg-subtle flex flex-col gap-3 p-3">
            <div className="flex items-end gap-2">
              <Field
                label={`Option ${k + 1} name`}
                required
                className="flex-1"
                error={errors.optionNames?.[k]?.message}
              >
                {(p) => (
                  <Input
                    icon={<SlidersHorizontal />}
                    {...p}
                    maxLength={ITEM_VARIANT_LIMITS.OPTION_NAME_MAX}
                    placeholder={k === 0 ? 'Size' : 'Flavour'}
                    {...register(`optionNames.${k}`)}
                  />
                )}
              </Field>
              <IconButton
                label={`Remove option ${nameLabel(k)}`}
                tone="outline"
                className="mb-1 size-11"
                onClick={() => removeOption(k)}
              >
                <Trash2 className="size-4" />
              </IconButton>
            </div>
            <Field label={`${nameLabel(k)} values`} required hint="Separate them with commas">
              {(p) => (
                <Input
                  icon={<ListIcon />}
                  {...p}
                  placeholder={k === 0 ? '500 g, 1 kg, 2 kg' : 'Chocolate, Vanilla'}
                  value={valueText[k] ?? ''}
                  onChange={(e) => {
                    const text = e.target.value;
                    setValueText((t) => t.map((x, i) => (i === k ? text : x)));
                  }}
                />
              )}
            </Field>
          </div>
        ))}
        {(errors.optionNames?.message ?? errors.optionNames?.root?.message) && (
          <FieldError>
            {errors.optionNames?.message ?? errors.optionNames?.root?.message}
          </FieldError>
        )}

        <div className="flex flex-wrap gap-2">
          {optionNames.length < ITEM_VARIANT_LIMITS.OPTIONS_MAX && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="size-4" />}
              onClick={addOption}
            >
              {hasOptions ? 'Add a second option' : 'Add options'}
            </Button>
          )}
          {hasOptions && (
            <Button
              variant="soft"
              size="sm"
              leftIcon={<Layers className="size-4" />}
              onClick={addCombinations}
            >
              Add combinations
            </Button>
          )}
        </div>
        {comboNote && (
          <p role="status" className="text-muted text-sm">
            {comboNote}
          </p>
        )}

        {hasOptions && rows.fields.length > 0 && (
          <p className="text-sm font-bold">
            {plural(rows.fields.length, 'combination')} you sell ({ITEM_VARIANT_LIMITS.MAX} at most)
          </p>
        )}
        {hasOptions &&
          rows.fields.map((f, n) => (
            <div key={f.id} className="border-line flex flex-col gap-2 border-t pt-3">
              <div className="flex items-end gap-2">
                <div
                  className={`grid flex-1 gap-2 ${optionNames.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}
                >
                  {optionNames.map((_, k) => (
                    <Field key={k} label={nameLabel(k)} required error={valueError(n, k)}>
                      {(p) => (
                        <Input
                          icon={<Tag />}
                          {...p}
                          maxLength={ITEM_VARIANT_LIMITS.VALUE_MAX}
                          {...register(`variants.${n}.options.${k}`)}
                        />
                      )}
                    </Field>
                  ))}
                </div>
                <IconButton
                  label={`Remove row ${n + 1}`}
                  tone="outline"
                  className="mb-1 size-11"
                  onClick={() => rows.remove(n)}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
              {comboError(n) && <FieldError>{comboError(n)}</FieldError>}
              <div className="grid grid-cols-2 gap-2">
                <Field label="Price" required error={rowError(n, 'price')}>
                  {(p) => (
                    <PrefixInput
                      {...p}
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      {...register(`variants.${n}.price`)}
                    />
                  )}
                </Field>
                <Field label="Offer price" optional error={rowError(n, 'offerPrice')}>
                  {(p) => (
                    <PrefixInput
                      {...p}
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      {...register(`variants.${n}.offerPrice`)}
                    />
                  )}
                </Field>
              </div>
              <Checkbox label="In stock" {...register(`variants.${n}.inStock`)} />
            </div>
          ))}
        {(errors.variants?.message ?? errors.variants?.root?.message) && (
          <FieldError>{errors.variants?.message ?? errors.variants?.root?.message}</FieldError>
        )}
        {hasOptions && rows.fields.length < ITEM_VARIANT_LIMITS.MAX && (
          <Button
            variant="soft"
            size="sm"
            className="self-start"
            leftIcon={<Plus className="size-4" />}
            onClick={() => rows.append(blankVariant(optionNames.map(() => '')))}
          >
            Add a row by hand
          </Button>
        )}
      </fieldset>

      <ExtrasEditor
        groups={extraGroups}
        onChange={(next) => setValue('extraGroups', next, { shouldDirty: true })}
        itemId={item?.id ?? null}
        searchItems={searchItems}
        errorOf={(n, f) => firstMessage(errors.extraGroups?.[n]?.[f])}
        error={errors.extraGroups?.message ?? errors.extraGroups?.root?.message}
      />

      <Field
        label="Category"
        optional
        hint="Your own grouping, e.g. Sarees"
        error={formState.errors.category?.message}
      >
        {(p) => <Input {...p} icon={<Tag />} maxLength={50} {...register('category')} />}
      </Field>
      <Field label="Description" optional error={formState.errors.description?.message}>
        {(p) => (
          <Textarea
            {...p}
            icon={<AlignLeft />}
            rows={2}
            maxLength={500}
            {...register('description')}
          />
        )}
      </Field>
      <OptionList>
        <Checkbox
          label="In stock"
          description="Customers can order it now."
          {...register('inStock')}
        />
        <Checkbox
          label="Hide from customers"
          description="Keep it in your list without showing it."
          {...register('isHidden')}
        />
      </OptionList>
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>
        Save item
      </Button>
    </form>
  );
}
