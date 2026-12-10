'use client';

import { couponInputSchema, type CouponInput, type DiscountType, type Item, OFFER_PHOTOS, offerInputSchema, type OfferInput, type OwnerOffer } from '@adsapp/shared';
import { Button, Card, Field, Input, Notice, PrefixInput, Segmented, Switch, Textarea } from '@adsapp/ui';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';

/** `<input type="datetime-local">` values are India time; the API takes ISO with an offset. */
const toIso = (local: string) => (local ? `${local}:00+05:30` : '');
function toLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}

interface FormValues {
  title: string;
  discountType: DiscountType;
  discountValue: string;
  buyQty: string;
  getQty: string;
  terms: string;
  validFrom: string;
  validTo: string;
  itemIds: string[];
  couponOn: boolean;
  totalLimit: string;
  couponExpiresAt: string;
}

export interface OfferSave {
  offer: OfferInput;
  /** null = no coupon (or switch it off). */
  coupon: CouponInput | null;
}

/** Create or edit an offer and its coupon (S-08, S-09). */
export function OfferForm({
  offer,
  items,
  itemsEnabled,
  upload,
  onSave,
}: {
  offer: OwnerOffer | null;
  items: Item[];
  itemsEnabled: boolean;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  /** `publish` = save then publish. */
  onSave: (v: OfferSave, publish: boolean) => Promise<void>;
}) {
  const locked = offer?.locked ?? false;
  // 1 to 3 photos, the first is the cover (S-08). Older drafts may only have a poster.
  const [photos, setPhotos] = useState<UploadedImage[]>(offer?.images.length ? offer.images : offer?.poster ? [offer.poster] : []);
  const form = useForm<FormValues>({
    defaultValues: {
      title: offer?.title ?? '',
      discountType: offer?.discountType ?? 'percent',
      discountValue: offer?.discountValue == null ? '' : offer.discountType === 'flat' ? String(offer.discountValue / 100) : String(offer.discountValue),
      buyQty: String(offer?.buyQty ?? ''),
      getQty: String(offer?.getQty ?? ''),
      terms: offer?.terms ?? '',
      validFrom: toLocal(offer?.validFrom ?? new Date().toISOString()),
      validTo: toLocal(offer?.validTo),
      itemIds: offer?.items.map((i) => i.id) ?? [],
      couponOn: !!offer?.coupon?.isActive,
      totalLimit: String(offer?.coupon?.totalLimit ?? ''),
      couponExpiresAt: toLocal(offer?.coupon?.expiresAt),
    },
  });
  const { register, handleSubmit, formState, watch, setValue, setError } = form;
  const type = watch('discountType');
  const couponOn = watch('couponOn');

  /** Builds the API body and checks it with the API's own schemas. */
  function build(v: FormValues): OfferSave | null {
    const num = (s: string) => (s.trim() === '' ? null : Number(s));
    const body: OfferInput = {
      title: v.title,
      images: photos.map((p) => p.key),
      discountType: v.discountType,
      discountValue: v.discountType === 'flat' ? (num(v.discountValue) == null ? null : Math.round(num(v.discountValue)! * 100)) : v.discountType === 'percent' ? num(v.discountValue) : null,
      buyQty: v.discountType === 'buy_x_get_y' ? num(v.buyQty) : null,
      getQty: v.discountType === 'buy_x_get_y' ? num(v.getQty) : null,
      terms: v.terms || null,
      validFrom: toIso(v.validFrom),
      validTo: toIso(v.validTo),
      itemIds: itemsEnabled ? v.itemIds : [],
    };
    let ok = true;
    const r = offerInputSchema.safeParse(body);
    if (!r.success) {
      ok = false;
      for (const i of r.error.issues) {
        const path = String(i.path[0] ?? 'root');
        const field = (path === 'buyQty' || path === 'getQty' ? 'buyQty' : path) as keyof FormValues;
        setError(field in v ? field : 'root.server', { message: i.message });
      }
    }
    let coupon: CouponInput | null = null;
    if (v.couponOn) {
      coupon = { totalLimit: Number(v.totalLimit), ...(v.couponExpiresAt ? { expiresAt: toIso(v.couponExpiresAt) } : {}) };
      const c = couponInputSchema.safeParse(coupon);
      if (!c.success) {
        ok = false;
        for (const i of c.error.issues) setError(i.path[0] === 'expiresAt' ? 'couponExpiresAt' : 'totalLimit', { message: i.path[0] === 'totalLimit' ? 'Enter how many coupons (1 to 1,00,000)' : i.message });
      }
    }
    return ok ? { offer: body, coupon } : null;
  }

  const submit = (publish: boolean) =>
    handleSubmit(async (v) => {
      const built = build(v);
      if (!built) return;
      try {
        await onSave(built, publish);
      } catch (e) {
        applyServerError(form, e, { OFFER_IMAGE_REQUIRED: 'Add at least one photo of the offer.', OFFER_LOCKED: 'Someone claimed this coupon, so the discount, terms and dates are locked. You can still raise the coupon limit.' });
      }
    });

  return (
    <form noValidate onSubmit={submit(false)} className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={offer ? 'Edit offer' : 'New offer'} back={{ href: '/shop/offers', label: 'Back to offers' }} />
      {locked && (
        <Notice tone="warning" icon={<Lock className="size-5" />} title="Coupon claimed — terms are locked">
          The discount, terms, dates and coupon expiry can't change now. You can still edit the title and photos, and raise the coupon limit.
        </Notice>
      )}
      <Card className="grid gap-5 p-4 sm:p-6 md:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">
            Photos ({photos.length} of {OFFER_PHOTOS.MAX}) <span className="text-danger">*</span>
          </span>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p, i) => (
              <ImageField
                key={p.key}
                label={i === 0 ? 'Cover' : `Photo ${i + 1}`}
                aspect="portrait"
                value={p}
                onChange={(v) => setPhotos((all) => (v ? all.map((x, j) => (j === i ? v : x)) : all.filter((_, j) => j !== i)))}
                upload={upload}
              />
            ))}
            {photos.length < OFFER_PHOTOS.MAX && (
              <ImageField label={photos.length === 0 ? 'Cover' : 'Add'} aspect="portrait" camera value={null} onChange={(v) => v && setPhotos((all) => [...all, v])} upload={upload} />
            )}
          </div>
          <span className="text-sm text-muted">1 to 3 photos, JPG, PNG or WebP, shown in a 4:5 frame. The first is the cover.</span>
        </div>
        <div className="flex flex-col gap-4">
          <Field label="Title" required error={formState.errors.title?.message}>
            {(p) => <Input {...p} maxLength={100} placeholder="Festive sale: 50% off men's wear" {...register('title', { required: 'Give the offer a title' })} />}
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Discount</span>
            <Segmented
              label="Discount type"
              value={type}
              onChange={(t) => !locked && setValue('discountType', t)}
              options={[
                { value: 'percent', label: '% off' },
                { value: 'flat', label: '₹ off' },
                { value: 'buy_x_get_y', label: 'Buy X get Y' },
                { value: 'free_item', label: 'Free item' },
              ]}
            />
          </div>
          {type === 'percent' && (
            <Field label="Percent off" error={formState.errors.discountValue?.message}>
              {(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={100} disabled={locked} {...register('discountValue')} />}
            </Field>
          )}
          {type === 'flat' && (
            <Field label="Amount off" error={formState.errors.discountValue?.message}>
              {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={1} disabled={locked} {...register('discountValue')} />}
            </Field>
          )}
          {type === 'buy_x_get_y' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Buy" error={formState.errors.buyQty?.message}>
                {(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={99} disabled={locked} {...register('buyQty')} />}
              </Field>
              <Field label="Get free">
                {(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={99} disabled={locked} {...register('getQty')} />}
              </Field>
            </div>
          )}
          {type === 'free_item' && <p className="text-sm text-muted">Say what's free in the title or terms, e.g. “Free bangle box on ₹500”.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Starts" error={formState.errors.validFrom?.message}>
              {(p) => <Input {...p} type="datetime-local" disabled={locked} {...register('validFrom')} />}
            </Field>
            <Field label="Ends" hint="It ends by itself then." error={formState.errors.validTo?.message}>
              {(p) => <Input {...p} type="datetime-local" disabled={locked} {...register('validTo')} />}
            </Field>
          </div>
          <Field label="Terms (optional)" error={formState.errors.terms?.message}>
            {(p) => <Textarea {...p} rows={3} maxLength={1000} disabled={locked} {...register('terms')} />}
          </Field>
        </div>
      </Card>

      {itemsEnabled && items.length > 0 && (
        <Card className="flex flex-col gap-3 p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Items in this offer (optional)</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {items.map((i) => (
              <label key={i.id} className="flex min-h-11 items-center gap-3 rounded-control border border-line px-3 has-checked:border-primary has-checked:bg-primary-soft/50">
                <input type="checkbox" value={i.id} className="size-5 accent-primary" {...register('itemIds')} />
                <span className="truncate">{i.name}</span>
              </label>
            ))}
          </div>
        </Card>
      )}

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <Switch label="Coupon for this offer" description="Customers claim it in the app and show it at your counter. One per person." checked={couponOn} onChange={(on) => setValue('couponOn', on)} />
        {couponOn && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="How many coupons" hint={offer?.coupon ? `${offer.coupon.claimedCount} claimed so far` : undefined} error={formState.errors.totalLimit?.message}>
              {(p) => <Input {...p} type="number" inputMode="numeric" min={offer?.coupon?.claimedCount ?? 1} {...register('totalLimit')} />}
            </Field>
            <Field label="Use by (optional)" hint="Defaults to the offer's end." error={formState.errors.couponExpiresAt?.message}>
              {(p) => <Input {...p} type="datetime-local" disabled={locked} {...register('couponExpiresAt')} />}
            </Field>
          </div>
        )}
      </Card>

      <FormError errors={formState.errors} />
      <div className="flex flex-wrap justify-end gap-3 px-4 sm:px-0">
        <Button type="submit" variant="outline" size="lg" loading={formState.isSubmitting}>
          {offer && offer.state !== 'draft' ? 'Save changes' : 'Save as draft'}
        </Button>
        {(!offer || offer.state === 'draft' || offer.state === 'paused') && (
          <Button size="lg" loading={formState.isSubmitting} onClick={() => void submit(true)()}>
            Save and publish
          </Button>
        )}
      </div>
    </form>
  );
}
