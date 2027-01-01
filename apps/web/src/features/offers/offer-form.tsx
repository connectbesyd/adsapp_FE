'use client';

import {
  couponInputSchema,
  type CouponDesign,
  type CouponInput,
  discountLabel,
  type DiscountType,
  type Item,
  OFFER_PHOTOS,
  offerInputSchema,
  type OfferInput,
  type OfferKind,
  type OwnerOffer,
  type PhotoShape,
} from '@adsapp/shared';
import {
  Button,
  Card,
  DateTimeField,
  Field,
  FieldLabel,
  Input,
  Notice,
  PrefixInput,
  Presets,
  Segmented,
  StickyActionBar,
  SuffixInput,
  Switch,
  Textarea,
} from '@adsapp/ui';
import { Percent, ScrollText } from 'lucide-react';
import { Gift, Lock, ShoppingBag, Ticket } from '@/components/solid-icons';
import { isApiError } from '@adsapp/api';
import { type BaseSyntheticEvent, useMemo, useState } from 'react';
import { ItemsFold } from './items-fold';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import type { PostPhoto, UploadPhoto } from '@/components/post-photos/post-photo';
import { PostPhotos } from '@/components/post-photos/post-photos';
import { CouponArt } from '@/features/coupons/coupon-art';
import { CouponDesignPicker } from '@/features/coupons/design-picker';
import { applyServerError } from '@/lib/forms';
import { useUnsavedChangesWarning } from '@/lib/use-unsaved-changes';
import { defaultPosterDesign, type PosterDesign } from './poster/poster-design';
import { PosterMaker } from './poster/poster-maker';
import { PosterTemplateStrip } from './poster/poster-template-strip';

/** Date-time values (`YYYY-MM-DDTHH:mm`, as from `datetime-local`) are India time; the API takes ISO with an offset. */
export const toIso = (local: string) => (local ? `${local}:00+05:30` : '');
export function toLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}

/** End-date shortcuts (UX P1-5): N days after the start, until 11:59 PM. */
const END_PRESETS = [
  { days: 3, label: '3 days' },
  { days: 7, label: '1 week' },
  { days: 14, label: '2 weeks' },
] as const;
export function endAfter(startLocal: string, days: number): string {
  const start = startLocal
    ? new Date(`${startLocal.slice(0, 10)}T00:00:00Z`)
    : new Date(Date.now() + 330 * 60_000);
  const end = new Date(start.getTime() + days * 86_400_000);
  return `${end.toISOString().slice(0, 10)}T23:59`;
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
  /** Rupees; empty = no minimum. */
  minBill: string;
  totalLimit: string;
  couponExpiresAt: string;
  couponDesign: CouponDesign;
}

export interface OfferSave {
  offer: OfferInput;
  /** null = no coupon (or switch it off). */
  coupon: CouponInput | null;
}

const PHOTO_REQUIRED = 'Add at least one photo of the offer.';

/**
 * Create or edit an offer and its coupon (S-08, S-09), or a coupon-only post
 * (`kind = coupon`): no photos (the app draws the coupon, shown as a live
 * preview), the coupon is always on and lasts until the end date.
 */
export function OfferForm({
  kind,
  offer,
  items,
  itemsEnabled,
  upload,
  onSave,
  shopName,
}: {
  kind: OfferKind;
  offer: OwnerOffer | null;
  items: Item[];
  itemsEnabled: boolean;
  /** Bottom line of a designed poster, by default. */
  shopName?: string;
  upload: UploadPhoto;
  /** `publish` = save then publish. */
  onSave: (v: OfferSave, publish: boolean) => Promise<void>;
}) {
  const locked = offer?.locked ?? false;
  const isCoupon = kind === 'coupon';
  // 1 to 3 photos, the first is the cover (S-08). Older drafts may only have a poster.
  const [photos, setPhotosState] = useState<PostPhoto[]>(
    offer?.images.length ? offer.images : offer?.poster ? [offer.poster] : [],
  );
  // One shape for all of them (27 Dec 2026).
  const startShape = offer?.photoShape ?? 'tall';
  const [photoShape, setPhotoShape] = useState<PhotoShape>(startShape);
  // Photo problems show under the photos and go away as soon as the photos change (test report T-4).
  const [photoError, setPhotoError] = useState<string | null>(null);
  const setPhotos = (next: PostPhoto[], shape: PhotoShape) => {
    setPhotosState(next);
    setPhotoShape(shape);
    setPhotoError(null);
  };
  // Poster maker: the last design is kept while the form is open, so a second poster starts from it.
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterDesign, setPosterDesign] = useState<PosterDesign | null>(null);
  const [posterStart, setPosterStart] = useState<PosterDesign | null>(null);
  const form = useForm<FormValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: {
      title: offer?.title ?? '',
      discountType: offer?.discountType ?? 'percent',
      discountValue:
        offer?.discountValue == null
          ? ''
          : offer.discountType === 'flat'
            ? String(offer.discountValue / 100)
            : String(offer.discountValue),
      buyQty: String(offer?.buyQty ?? ''),
      getQty: String(offer?.getQty ?? ''),
      terms: offer?.terms ?? '',
      validFrom: toLocal(offer?.validFrom ?? new Date().toISOString()),
      validTo: toLocal(offer?.validTo),
      itemIds: offer?.items.map((i) => i.id) ?? [],
      couponOn: isCoupon || !!offer?.coupon?.isActive,
      minBill: offer?.minBill ? String(offer.minBill / 100) : '',
      totalLimit: String(offer?.coupon?.totalLimit ?? ''),
      couponExpiresAt: toLocal(offer?.coupon?.expiresAt),
      couponDesign: offer?.couponDesign ?? 'classic',
    },
  });
  const { register, handleSubmit, formState, setValue, setError, control } = form;
  // How many items are ticked, for the folded Items header.
  const itemIds = useWatch({ control, name: 'itemIds' }) ?? [];
  // Warn before leaving with unsaved edits; photos live outside the form, so compare their keys.
  const startPhotos = offer?.images.length ? offer.images : offer?.poster ? [offer.poster] : [];
  const photosChanged =
    photos.map((p) => p.key).join() !== startPhotos.map((p) => p.key).join() ||
    photoShape !== startShape;
  useUnsavedChangesWarning(formState.isDirty || photosChanged);
  const [type, couponOn, couponDesign, title, discountValue, buyQty, getQty, validFrom] = useWatch({
    control,
    name: [
      'discountType',
      'couponOn',
      'couponDesign',
      'title',
      'discountValue',
      'buyQty',
      'getQty',
      'validFrom',
    ],
  });
  const totalLimit = useWatch({ control, name: 'totalLimit' });
  const num = (s: string) => (s.trim() === '' ? null : Number(s));
  const needsValue = type === 'percent' || type === 'flat';
  const previewLabel =
    needsValue && num(discountValue) == null
      ? 'Your discount'
      : discountLabel({
          discountType: type,
          discountValue:
            type === 'flat' ? Math.round((num(discountValue) ?? 0) * 100) : num(discountValue),
          buyQty: num(buyQty),
          getQty: num(getQty),
        });

  // A poster is drawn in the shape of the photos beside it; on its own it is Tall.
  const posterShape: PhotoShape = photos.length > 0 ? photoShape : 'tall';
  // What the design thumbnails show: the last poster's design, or this offer's text.
  const posterDiscount = previewLabel === 'Your discount' ? '' : previewLabel;
  const posterBase = useMemo(
    () => posterDesign ?? defaultPosterDesign({ discountLabel: posterDiscount, title, shopName }),
    [posterDesign, posterDiscount, title, shopName],
  );

  /** Builds the API body and checks it with the API's own schemas. */
  function build(v: FormValues): OfferSave | null {
    const body: OfferInput = {
      kind,
      couponDesign: v.couponDesign,
      title: v.title,
      images: isCoupon ? [] : photos.map((p) => p.key),
      photoShape,
      discountType: v.discountType,
      discountValue:
        v.discountType === 'flat'
          ? num(v.discountValue) == null
            ? null
            : Math.round(num(v.discountValue)! * 100)
          : v.discountType === 'percent'
            ? num(v.discountValue)
            : null,
      buyQty: v.discountType === 'buy_x_get_y' ? num(v.buyQty) : null,
      getQty: v.discountType === 'buy_x_get_y' ? num(v.getQty) : null,
      // It is the coupon's: it goes with the coupon, unless a claim locked it.
      minBill: locked
        ? offer?.minBill
        : (isCoupon || v.couponOn) && num(v.minBill) != null
          ? Math.round(num(v.minBill)! * 100)
          : null,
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
        if (path === 'images') {
          setPhotoError(photos.length === 0 ? PHOTO_REQUIRED : i.message);
          continue;
        }
        const field = (
          path === 'buyQty' || path === 'getQty' ? 'buyQty' : path
        ) as keyof FormValues;
        setError(field in v ? field : 'root.server', { message: i.message });
      }
    }
    let coupon: CouponInput | null = null;
    if (isCoupon || v.couponOn) {
      // A coupon-only post's coupon lasts until the post ends.
      coupon = {
        totalLimit: Number(v.totalLimit),
        ...(!isCoupon && v.couponExpiresAt ? { expiresAt: toIso(v.couponExpiresAt) } : {}),
      };
      const c = couponInputSchema.safeParse(coupon);
      if (!c.success) {
        ok = false;
        for (const i of c.error.issues)
          setError(i.path[0] === 'expiresAt' ? 'couponExpiresAt' : 'totalLimit', {
            message:
              i.path[0] === 'totalLimit' ? 'Enter how many coupons (1 to 1,00,000)' : i.message,
          });
      }
    }
    return ok ? { offer: body, coupon } : null;
  }

  // Some issues land on values that aren't registered inputs (discountType,
  // couponDesign, itemIds.N from the server); such an error would block
  // handleSubmit until cleared, so every submit starts clean.
  const submit = (publish: boolean) => (e?: BaseSyntheticEvent) => {
    form.clearErrors();
    return validSubmit(publish)(e);
  };
  const validSubmit = (publish: boolean) =>
    handleSubmit(async (v) => {
      const built = build(v);
      if (!built) return;
      try {
        await onSave(built, publish);
      } catch (e) {
        if (isApiError(e, 'OFFER_IMAGE_REQUIRED')) return setPhotoError(PHOTO_REQUIRED);
        if (
          isApiError(e, 'VALIDATION_FAILED') &&
          e.issues.some((i) => i.path?.startsWith('images'))
        ) {
          setPhotoError(e.issues.find((i) => i.path?.startsWith('images'))!.message);
          return;
        }
        if (isApiError(e, 'COUPON_REQUIRED'))
          return setError('totalLimit', { message: 'Enter how many coupons to give' });
        applyServerError(form, e, {
          OFFER_LOCKED:
            'Someone claimed this coupon, so the discount, minimum bill, terms and dates are locked. You can still raise the coupon limit.',
        });
      }
    });

  return (
    <form noValidate onSubmit={submit(false)} className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title={
          isCoupon ? (offer ? 'Edit coupon' : 'New coupon') : offer ? 'Edit offer' : 'New offer'
        }
        back={{ href: '/shop/offers', label: 'Back to offers' }}
      />
      {locked && (
        <Notice
          tone="warning"
          icon={<Lock className="size-5" />}
          title="Coupon claimed — terms are locked"
        >
          {isCoupon
            ? "The discount, minimum bill, terms and dates can't change now. You can still edit the title and raise the coupon limit."
            : "The discount, minimum bill, terms, dates and coupon expiry can't change now. You can still edit the title and photos, and raise the coupon limit."}
        </Notice>
      )}
      <Card className="grid grid-cols-1 gap-5 p-4 sm:p-6 md:grid-cols-[300px_minmax(0,1fr)]">
        {isCoupon ? (
          <div className="flex min-w-0 flex-col gap-2">
            <FieldLabel>Preview</FieldLabel>
            <CouponArt
              design={couponDesign}
              discountLabel={previewLabel}
              title={title || 'Your coupon title'}
            />
            <span className="text-muted text-sm">
              Customers see this card and scratch to get their code.
            </span>
            <div className="mt-2">
              <CouponDesignPicker
                value={couponDesign}
                onChange={(d) => setValue('couponDesign', d)}
                discountLabel={previewLabel}
              />
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-2">
            <PostPhotos
              camera
              photos={photos}
              shape={photoShape}
              onChange={setPhotos}
              upload={upload}
              post={{
                name: shopName ?? 'Your shop',
                badge: previewLabel,
                title: title || 'Your offer title',
              }}
              error={photoError ?? undefined}
            />
            <div className="mt-2">
              <PosterTemplateStrip
                design={posterBase}
                shape={posterShape}
                disabled={photos.length >= OFFER_PHOTOS.MAX}
                onPick={(template) => {
                  setPosterStart({ ...posterBase, template });
                  setPosterOpen(true);
                }}
              />
              <span className="text-muted text-sm">
                {photos.length >= OFFER_PHOTOS.MAX
                  ? 'Remove a photo to add a poster.'
                  : 'Tap a design, pick colours and type your offer. It is added as a photo.'}
              </span>
            </div>
            {posterOpen && posterStart && (
              <PosterMaker
                initial={posterStart}
                shape={posterShape}
                upload={upload}
                onAdded={(poster, design) => {
                  setPhotos([...photos, poster], posterShape);
                  setPosterDesign(design);
                }}
                onClose={() => setPosterOpen(false)}
              />
            )}
          </div>
        )}
        <div className="flex flex-col gap-4">
          <Field label="Title" required error={formState.errors.title?.message}>
            {(p) => (
              <Input
                {...p}
                maxLength={100}
                placeholder={
                  isCoupon ? '₹100 off on bills above ₹999' : "Festive sale: 50% off men's wear"
                }
                {...register('title', {
                  required: isCoupon ? 'Give the coupon a title' : 'Give the offer a title',
                })}
              />
            )}
          </Field>
          <div className="flex flex-col gap-2">
            <FieldLabel required>Discount</FieldLabel>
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
            <Field label="Percent off" required error={formState.errors.discountValue?.message}>
              {(p) => (
                <div className="flex flex-col gap-2">
                  <SuffixInput
                    icon={<Percent />}
                    {...p}
                    suffix="% off"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100}
                    disabled={locked}
                    {...register('discountValue')}
                  />
                  {!locked && (
                    <Presets
                      options={['10', '20', '25', '50'].map((v) => ({ value: v, label: `${v}%` }))}
                      value={discountValue}
                      onChange={(v) =>
                        setValue('discountValue', v, {
                          shouldDirty: true,
                          shouldValidate: formState.isSubmitted,
                        })
                      }
                    />
                  )}
                </div>
              )}
            </Field>
          )}
          {type === 'flat' && (
            <Field label="Amount off" required error={formState.errors.discountValue?.message}>
              {(p) => (
                <PrefixInput
                  {...p}
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  disabled={locked}
                  {...register('discountValue')}
                />
              )}
            </Field>
          )}
          {type === 'buy_x_get_y' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Buy" required error={formState.errors.buyQty?.message}>
                {(p) => (
                  <Input
                    icon={<ShoppingBag />}
                    {...p}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={99}
                    disabled={locked}
                    {...register('buyQty')}
                  />
                )}
              </Field>
              <Field label="Get free" required>
                {(p) => (
                  <Input
                    icon={<Gift />}
                    {...p}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={99}
                    disabled={locked}
                    {...register('getQty')}
                  />
                )}
              </Field>
            </div>
          )}
          {type === 'free_item' && (
            <p className="text-muted text-sm">
              Say what's free in the title or terms, e.g. “Free bangle box on ₹500”.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label={isCoupon ? 'Claim from' : 'Starts'}
              required
              error={formState.errors.validFrom?.message}
            >
              {(p) => (
                <Controller
                  control={control}
                  name="validFrom"
                  render={({ field }) => (
                    <DateTimeField {...p} {...field} timeLabel="Start time" disabled={locked} />
                  )}
                />
              )}
            </Field>
            <Field
              label={isCoupon ? 'Valid till' : 'Ends'}
              required
              hint={isCoupon ? 'Claim and use until then.' : 'It ends by itself then.'}
              error={formState.errors.validTo?.message}
            >
              {(p) => (
                <Controller
                  control={control}
                  name="validTo"
                  render={({ field }) => (
                    <DateTimeField
                      {...p}
                      {...field}
                      presets={
                        locked
                          ? undefined
                          : END_PRESETS.map((e) => ({
                              label: e.label,
                              value: endAfter(validFrom, e.days),
                            }))
                      }
                      min={validFrom ? validFrom.slice(0, 10) : undefined}
                      timeLabel="End time"
                      defaultTime="23:59"
                      disabled={locked}
                    />
                  )}
                />
              )}
            </Field>
          </div>
          <Field label="Terms" optional error={formState.errors.terms?.message}>
            {(p) => (
              <Textarea
                {...p}
                icon={<ScrollText />}
                rows={3}
                maxLength={1000}
                disabled={locked}
                placeholder="e.g. On bills above ₹499. Not with other offers."
                {...register('terms')}
              />
            )}
          </Field>
        </div>
      </Card>

      {itemsEnabled && items.length > 0 && (
        <Card className="flex flex-col gap-3 p-4 sm:p-6">
          <ItemsFold
            heading={
              <>
                <span className="text-base font-semibold">Items in this offer</span>
                <span className="bg-canvas text-muted rounded-md px-1.5 py-px text-[11px] font-semibold">
                  Optional
                </span>
              </>
            }
            note="Leave empty for the whole shop"
            chosen={itemIds.length}
          >
            <div className="grid gap-2 sm:grid-cols-2">
              {items.map((i) => (
                <label
                  key={i.id}
                  className="rounded-field border-field has-checked:border-primary has-checked:bg-primary-soft bg-surface flex min-h-12 cursor-pointer items-center gap-3 border px-3.5"
                >
                  <input
                    type="checkbox"
                    value={i.id}
                    className="accent-primary size-5"
                    {...register('itemIds')}
                  />
                  <span className="line-clamp-2 break-words">
                    {i.name}
                    {i.isHidden && <span className="text-muted"> · hidden in your shop</span>}
                  </span>
                </label>
              ))}
            </div>
          </ItemsFold>
        </Card>
      )}

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        {isCoupon ? (
          <div className="flex flex-col gap-1">
            <h2 className="text-[17px] font-extrabold">Coupons to give</h2>
            <p className="text-muted text-sm">
              Customers claim one each in the app, scratch to see the code and show it at your
              counter.
            </p>
          </div>
        ) : (
          <Switch
            label="Coupon for this offer"
            description="Customers claim it in the app and show it at your counter. One per person."
            checked={couponOn}
            onChange={(on) => setValue('couponOn', on)}
          />
        )}
        {(isCoupon || couponOn) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="How many coupons"
              required={isCoupon}
              hint={offer?.coupon ? `${offer.coupon.claimedCount} claimed so far` : undefined}
              error={formState.errors.totalLimit?.message}
            >
              {(p) => (
                <div className="flex flex-col gap-2">
                  <Input
                    {...p}
                    icon={<Ticket />}
                    type="number"
                    inputMode="numeric"
                    min={offer?.coupon?.claimedCount ?? 1}
                    {...register('totalLimit')}
                  />
                  <Presets
                    options={['50', '100', '250', '500']
                      .filter((v) => Number(v) >= (offer?.coupon?.claimedCount ?? 1))
                      .map((v) => ({ value: v, label: v }))}
                    value={totalLimit}
                    onChange={(v) =>
                      setValue('totalLimit', v, {
                        shouldDirty: true,
                        shouldValidate: formState.isSubmitted,
                      })
                    }
                  />
                </div>
              )}
            </Field>
            <Field
              label="Minimum bill"
              optional
              hint="Leave empty for no minimum. An online order under it can't use the coupon."
              error={formState.errors.minBill?.message}
            >
              {(p) => (
                <PrefixInput
                  {...p}
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  disabled={locked}
                  {...register('minBill')}
                />
              )}
            </Field>
            {!isCoupon && (
              <Field
                label="Use by"
                optional
                hint="Defaults to the offer's end."
                error={formState.errors.couponExpiresAt?.message}
              >
                {(p) => (
                  <Controller
                    control={control}
                    name="couponExpiresAt"
                    render={({ field }) => (
                      <DateTimeField
                        {...p}
                        {...field}
                        timeLabel="Use-by time"
                        defaultTime="23:59"
                        disabled={locked}
                      />
                    )}
                  />
                )}
              </Field>
            )}
          </div>
        )}
        {!isCoupon && couponOn && (
          <CouponDesignPicker
            value={couponDesign}
            onChange={(d) => setValue('couponDesign', d)}
            discountLabel={previewLabel}
          />
        )}
      </Card>

      <FormError errors={formState.errors} />
      {/* Sits on the dashboard's phone nav (4rem + the home-indicator inset), not under it. */}
      <StickyActionBar className="bottom-[calc(4rem+env(safe-area-inset-bottom))] pb-3">
        <Button
          type="submit"
          variant="outline"
          size="lg"
          className="flex-1"
          loading={formState.isSubmitting}
        >
          {offer && offer.state !== 'draft' ? 'Save changes' : 'Save draft'}
        </Button>
        {(!offer || offer.state === 'draft' || (offer.state === 'paused' && !offer.suspended)) && (
          <Button
            size="lg"
            className="flex-[2]"
            loading={formState.isSubmitting}
            onClick={() => void submit(true)()}
          >
            Save and publish
          </Button>
        )}
      </StickyActionBar>
    </form>
  );
}
