'use client';

import { type AdminRole, type AdminShopDetail, type AdminShopEditInput, adminShopEditSchema } from '@adsapp/shared';
import { Button, CategoryIcon, Field, Input, SearchSelect, Sheet, Textarea } from '@adsapp/ui';
import { Hash, Landmark, MapPin, Pencil, Phone, Store } from 'lucide-react';
import { useState } from 'react';
import { Controller, type FieldErrors, type Resolver, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { useAct, useCategories } from '@/lib/queries';

export interface ShopEditValues {
  name: string;
  description: string;
  categoryId: string;
  addressLine: string;
  landmark: string;
  pincode: string;
  landline: string;
}

/** Support gets phone numbers masked (rule 13): "04•••••678" can't go in the box, or it would be saved as the number. */
const isMasked = (landline: string | null) => !!landline && landline.includes('•');

function startValues(shop: AdminShopDetail): ShopEditValues {
  return {
    name: shop.name,
    description: shop.description ?? '',
    categoryId: shop.category?.id ?? '',
    addressLine: shop.addressLine ?? '',
    landmark: shop.landmark ?? '',
    pincode: shop.pincode ?? '',
    landline: isMasked(shop.landline) ? '' : (shop.landline ?? ''),
  };
}

/** Only what changed, an emptied box as null: the log then shows exactly what was fixed. */
export function shopEdits(shop: AdminShopDetail, values: ShopEditValues): AdminShopEditInput {
  const before = startValues(shop);
  const changed = (Object.keys(before) as (keyof ShopEditValues)[]).filter((k) => values[k].trim() !== before[k].trim());
  return Object.fromEntries(changed.map((k) => [k, k === 'name' || k === 'categoryId' ? values[k].trim() : values[k].trim() || null]));
}

/** The API's own schema, on the changes only. */
const resolverFor =
  (shop: AdminShopDetail): Resolver<ShopEditValues> =>
  (values) => {
    const edits = shopEdits(shop, values);
    const r = adminShopEditSchema.safeParse(edits);
    if (r.success || Object.keys(edits).length === 0) return { values, errors: {} };
    const errors: FieldErrors<ShopEditValues> = {};
    for (const i of r.error.issues) errors[i.path[0] as keyof ShopEditValues] ??= { type: 'validate', message: i.message };
    return { values: {}, errors };
  };

/** "Edit details" with its sheet (A-05): every admin role, on the owner's request; logged with the old and new text. */
export function EditShopButton({ shop, role }: { shop: AdminShopDetail; role: AdminRole }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" leftIcon={<Pencil className="size-4" />} onClick={() => setOpen(true)}>
        Edit details
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Edit shop details"
        description="Only when the owner asks for it. The old and the new text are kept in the activity log."
      >
        <EditShopForm shop={shop} role={role} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function EditShopForm({ shop, role, onDone }: { shop: AdminShopDetail; role: AdminRole; onDone: () => void }) {
  const act = useAct();
  const categories = useCategories();
  const form = useForm<ShopEditValues>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: resolverFor(shop), defaultValues: startValues(shop) });
  const { register, control, handleSubmit, formState } = form;
  const { errors } = formState;
  // The server keeps these on a published shop; without them customers can't find it.
  const published = !!shop.publishedAt;
  // The shop's own category stays in the list also when it was switched off.
  const list = categories.data ?? [];
  const own = shop.category;
  const options = [...(own && !list.some((c) => c.id === own.id) ? [{ id: own.id, name: own.name, icon: null, slug: '' }] : []), ...list.filter((c) => c.isActive || c.id === own?.id)];

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) =>
        void handleSubmit(async (values) => {
          const edits = shopEdits(shop, values);
          if (Object.keys(edits).length === 0) return onDone();
          try {
            await act(() => adminApi.patch(`/admin/shops/${shop.id}`, edits), ['shop', 'shops', 'new-shops'], 'Shop details saved');
            onDone();
          } catch (err) {
            applyServerError(form, err);
          }
        })(e)
      }
    >
      <Field label="Shop name" required error={errors.name?.message}>
        {(p) => <Input icon={<Store />} {...p} maxLength={80} {...register('name')} />}
      </Field>
      <Field label="Category" required error={errors.categoryId?.message}>
        {(p) => (
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <SearchSelect
                {...p}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Choose a category"
                searchPlaceholder="Find a category"
                options={options.map((c) => ({ value: c.id, label: c.name, icon: <CategoryIcon plain icon={c.icon} slug={c.slug} className="size-6" /> }))}
              />
            )}
          />
        )}
      </Field>
      <Field label="Description" optional error={errors.description?.message}>
        {(p) => <Textarea {...p} rows={3} maxLength={500} {...register('description')} />}
      </Field>
      <Field label="Address" required={published} optional={!published} error={errors.addressLine?.message}>
        {(p) => <Input icon={<MapPin />} {...p} maxLength={200} {...register('addressLine')} />}
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Landmark" optional error={errors.landmark?.message}>
          {(p) => <Input icon={<Landmark />} {...p} maxLength={100} {...register('landmark')} />}
        </Field>
        <Field label="PIN code" required={published} optional={!published} error={errors.pincode?.message}>
          {(p) => <Input icon={<Hash />} {...p} inputMode="numeric" maxLength={6} {...register('pincode')} />}
        </Field>
      </div>
      <Field
        label="Landline"
        optional
        hint={role === 'support' && isMasked(shop.landline) ? `Now ${shop.landline}. Leave it empty to keep that number.` : undefined}
        error={errors.landline?.message}
      >
        {(p) => <Input icon={<Phone />} {...p} type="tel" inputMode="tel" maxLength={20} {...register('landline')} />}
      </Field>
      <p className="text-muted text-sm">The owner changes the opening hours, WhatsApp number, photos and map pin in their own dashboard.</p>
      <FormError errors={errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>
        Save changes
      </Button>
    </form>
  );
}
