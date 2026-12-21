'use client';

import { errorMessage } from '@adsapp/api';
import {
  type Category,
  DEFAULT_SHOP_TIMINGS,
  type OwnerShop,
  SHOP_LIMITS,
  createShopSchema,
  type CreateShopInput,
  REFERRAL_CODE_MAX,
  shopContactSchema,
  type ShopContactInput,
  shopLocationSchema,
  type ShopLocationInput,
  type ShopPhotosInput,
} from '@adsapp/shared';
import { Button, cn, Field, FieldError, FieldLabel, Input, Notice, PrefixInput, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { AlignLeft, Crosshair, MapPin, Phone, Store } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { CategoryIcon } from '@/components/category-icon';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { MapPin as MapPinPicker, mapsAvailable } from '@/components/map-pin';
import { PlaceSearch } from '@/components/place-search';
import { applyServerError } from '@/lib/forms';
import { currentPosition } from '@/lib/location';
import { TimingsEditor } from './timings-editor';

export type Upload = (kind: 'logo' | 'signboard' | 'banner' | 'photo', file: File, onProgress: (f: number) => void) => Promise<string>;

function StepActions({ busy, onBack, submitLabel = 'Save and continue', extra }: { busy: boolean; onBack?: () => void; submitLabel?: string; extra?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      {onBack && (
        <Button variant="outline" onClick={onBack} disabled={busy}>
          Back
        </Button>
      )}
      {extra}
      <Button type="submit" className="ml-auto" size="lg" loading={busy}>
        {submitLabel}
      </Button>
    </div>
  );
}

/** Step 1 — name, category from icons, description; logo once the shop exists. */
export function BasicsStep({
  shop,
  categories,
  upload,
  onSubmit,
  submitLabel,
}: {
  shop: OwnerShop | null;
  categories: Category[];
  upload: Upload;
  /** When creating, the optional referral code is sent too; it can't be changed later. */
  onSubmit: (v: CreateShopInput) => Promise<void>;
  submitLabel?: string;
}) {
  const [logo, setLogo] = useState<UploadedImage | null>(shop?.logo ?? null);
  // One form for create and edit; the referral code is asked only when creating (never changed later).
  const form = useForm<CreateShopInput>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(createShopSchema),
    defaultValues: { name: shop?.name ?? '', categoryId: shop?.category?.id ?? '', description: shop?.description ?? '', logo: shop?.logo?.key ?? null, referralCode: '' },
  });
  const { register, handleSubmit, formState, control } = form;
  const description = useWatch({ control, name: 'description' });
  // A category suspended after the shop picked it isn't in the active list; keep showing it so it stays selected.
  const choices = shop?.category && !categories.some((c) => c.id === shop.category!.id) ? [...categories, shop.category] : categories;
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          const { referralCode, ...basics } = v;
          await onSubmit(shop ? { ...basics, logo: logo?.key ?? null } : { ...basics, logo: null, referralCode });
        } catch (e) {
          applyServerError(form, e, { SHOP_ALREADY_EXISTS: 'You already have a shop. Open your dashboard instead.' });
        }
      })}
    >
      <Field label="Shop name" required hint="How customers find you in search." error={formState.errors.name?.message}>
        {(p) => <Input {...p} icon={<Store />} maxLength={80} autoComplete="organization" {...register('name')} />}
      </Field>
      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2">
              <FieldLabel required>Category</FieldLabel>
            </legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {choices.map((c) => (
                <label key={c.id} className={cn('relative flex min-h-11 cursor-pointer flex-col items-center gap-1.5 rounded-field border bg-surface p-2.5 text-center text-xs leading-tight font-semibold transition-colors has-focus-visible:ring-4 has-focus-visible:ring-primary/20', field.value === c.id ? 'border-primary bg-primary-soft text-primary-ink ring-1 ring-primary' : 'border-field hover:bg-subtle', fieldState.error && field.value !== c.id && 'border-danger/50')}>
                  <input type="radio" className="sr-only" name={field.name} value={c.id} checked={field.value === c.id} onChange={() => field.onChange(c.id)} />
                  <CategoryIcon icon={c.icon} slug={c.slug} className="size-11" iconClassName="size-5" />
                  {c.name}
                </label>
              ))}
            </div>
            {fieldState.error && <FieldError>Pick the category that fits what you sell best.</FieldError>}
          </fieldset>
        )}
      />
      <Field label="Short description" optional hint="Say what you sell. Shows under your name everywhere." counter={`${(description ?? '').length} / 500`} error={formState.errors.description?.message}>
        {(p) => <Textarea {...p} icon={<AlignLeft />} rows={3} maxLength={500} placeholder="Fresh cakes, puffs and snacks baked every morning." {...register('description')} />}
      </Field>
      {shop ? (
        <ImageField label="Logo" optional value={logo} onChange={setLogo} upload={(f, p) => upload('logo', f, p)} className="max-w-40" />
      ) : (
        <>
          <p className="text-sm text-muted">You can add a logo after this step.</p>
          <Field label="Referral code" optional hint="If someone referred you to Adsapp, type their code. You can't change it later." error={formState.errors.referralCode?.message}>
            {(p) => <Input {...p} maxLength={REFERRAL_CODE_MAX} autoComplete="off" autoCapitalize="characters" spellCheck={false} className="uppercase" {...register('referralCode')} />}
          </Field>
        </>
      )}
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} submitLabel={submitLabel} />
    </form>
  );
}

/** Step 2 — the pin (GPS or map) and the address; the area comes from the pin, on the server. */
export function LocationStep({ shop, onSubmit, onBack, submitLabel }: { shop: OwnerShop; onSubmit: (v: ShopLocationInput) => Promise<void>; onBack?: () => void; submitLabel?: string }) {
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  /** The pin was put at the middle of a searched area: it still needs a drag. */
  const [rough, setRough] = useState(false);
  const form = useForm<ShopLocationInput>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(shopLocationSchema),
    defaultValues: {
      lat: shop.location?.lat ?? (undefined as unknown as number),
      lng: shop.location?.lng ?? (undefined as unknown as number),
      addressLine: shop.addressLine ?? '',
      landmark: shop.landmark ?? '',
      pincode: shop.pincode ?? '',
    },
  });
  const { register, handleSubmit, formState, setValue, control } = form;
  const [lat, lng] = useWatch({ control, name: ['lat', 'lng'] });
  const pinned = Number.isFinite(lat) && Number.isFinite(lng);

  async function gps() {
    setLocating(true);
    setGpsError(null);
    try {
      const p = await currentPosition();
      setValue('lat', p.lat, { shouldValidate: true });
      setValue('lng', p.lng, { shouldValidate: true });
      setAccuracy(p.accuracy);
      setRough(false);
    } catch (e) {
      setGpsError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  function pinAt(p: { lat: number; lng: number }) {
    setValue('lat', p.lat, { shouldValidate: true });
    setValue('lng', p.lng, { shouldValidate: true });
    setAccuracy(null);
    setRough(false);
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <div className="flex flex-col gap-3 rounded-card bg-subtle p-4">
        <p className="font-semibold">Where is your shop?</p>
        <p className="text-sm text-muted">
          {mapsAvailable() ? 'Stand at your shop and tap the button, or find your area and drag the pin onto your shop.' : 'Stand at your shop and tap the button. Customers find you by this pin.'}
        </p>
        <Button variant="soft" loading={locating} leftIcon={<Crosshair className="size-4" />} onClick={() => void gps()} className="self-start">
          {pinned ? 'Use my location again' : 'Use my location'}
        </Button>
        {mapsAvailable() && (
          <>
            <PlaceSearch near={pinned ? { lat, lng } : null} label="Find your area to move the map" onPick={(p) => {
                pinAt(p);
                setRough(true);
              }} />
            <MapPinPicker value={pinned ? { lat, lng } : null} onChange={pinAt} />
            {rough && <Notice tone="warning">The pin is in the middle of that area. Drag it onto your shop.</Notice>}
          </>
        )}
        {pinned && (
          <p className="flex items-center gap-2 text-sm text-success">
            <MapPin className="size-4" aria-hidden /> Pin set at {lat.toFixed(5)}, {lng.toFixed(5)}
          </p>
        )}
        {accuracy != null && accuracy > 100 && (
          <Notice tone="warning">
            Your pin may be off by about {Math.round(accuracy)} m. {mapsAvailable() ? 'Drag it onto your shop.' : 'Try again outside, near the shop front.'}
          </Notice>
        )}
        {(gpsError || formState.errors.lat) && <FieldError>{gpsError ?? 'Set your shop’s location: use your location or search for the area.'}</FieldError>}
      </div>
      <Field label="Address" required hint="Building, street — as customers would find it." error={formState.errors.addressLine?.message}>
        {(p) => <Input {...p} icon={<MapPin />} maxLength={200} autoComplete="street-address" {...register('addressLine')} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Landmark" optional hint="Helps people find you, e.g. “Opp. bus stand”." error={formState.errors.landmark?.message}>
          {(p) => <Input {...p} maxLength={100} {...register('landmark')} />}
        </Field>
        <Field label="PIN code" required error={formState.errors.pincode?.message}>
          {(p) => <Input {...p} inputMode="numeric" maxLength={6} autoComplete="postal-code" {...register('pincode')} />}
        </Field>
      </div>
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} onBack={onBack} submitLabel={submitLabel} />
    </form>
  );
}

/** Step 3 — all optional: shop-front photo, banner, up to 8 more (the step can be skipped). */
export function PhotosStep({ shop, upload, onSubmit, onBack, onSkip, submitLabel }: { shop: OwnerShop; upload: Upload; onSubmit: (v: ShopPhotosInput) => Promise<void>; onBack?: () => void; onSkip?: () => void; submitLabel?: string }) {
  const [front, setFront] = useState<UploadedImage | null>(shop.signboardPhoto);
  const [banner, setBanner] = useState<UploadedImage | null>(shop.bannerImage);
  const [photos, setPhotos] = useState<UploadedImage[]>(shop.photos);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        onSubmit({ signboardPhoto: front?.key ?? null, bannerImage: banner?.key ?? null, photos: photos.map((p) => p.key) })
          // The shared text for the code (MEDIA_NOT_READY, PHOTO_LIMIT…), not the server's raw message.
          .catch((err: unknown) => setError(errorMessage(err)))
          .finally(() => setBusy(false));
      }}
    >
      <Notice tone="info">Photos are optional. Shops with a clear shop-front photo get more visits. You can add them later too.</Notice>
      <ImageField label="Shop-front photo" optional hint="Take it with the name board visible." camera aspect="wide" value={front} onChange={setFront} upload={(f, p) => upload('signboard', f, p)} />
      <ImageField label="Banner for the top of your shop page" optional aspect="wide" value={banner} onChange={setBanner} upload={(f, p) => upload('banner', f, p)} />
      <div className="flex flex-col gap-2">
        <FieldLabel optional aside={`${photos.length} of ${SHOP_LIMITS.MAX_PHOTOS}`}>More photos</FieldLabel>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <ImageField key={p.key} label={`Photo ${i + 1}`} labelHidden value={p} onChange={(v) => setPhotos((all) => (v ? all.map((x, j) => (j === i ? v : x)) : all.filter((_, j) => j !== i)))} upload={(f, pr) => upload('photo', f, pr)} />
          ))}
          {photos.length < SHOP_LIMITS.MAX_PHOTOS && (
            <ImageField label="Add a photo" labelHidden value={null} onChange={(v) => v && setPhotos((all) => [...all, v])} upload={(f, p) => upload('photo', f, p)} />
          )}
        </div>
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      <StepActions busy={busy} onBack={onBack} submitLabel={submitLabel} extra={onSkip && <Button variant="ghost" onClick={onSkip} disabled={busy}>Skip for now</Button>} />
    </form>
  );
}

/** Step 4 — opening hours, WhatsApp (prefilled from the verified phone), landline. */
export function ContactStepForm({ shop, ownerPhone, onSubmit, onBack, submitLabel }: { shop: OwnerShop; ownerPhone: string | null; onSubmit: (v: ShopContactInput) => Promise<void>; onBack?: () => void; submitLabel?: string }) {
  const form = useForm<ShopContactInput>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(shopContactSchema),
    defaultValues: {
      timings: shop.timings ?? DEFAULT_SHOP_TIMINGS,
      whatsapp: (shop.whatsapp ?? ownerPhone ?? '').replace(/^\+91/, ''),
      landline: shop.landline ?? '',
    },
  });
  const { register, handleSubmit, formState, control } = form;
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <div className="flex flex-col gap-2">
        <FieldLabel required>Opening hours</FieldLabel>
        <Controller control={control} name="timings" render={({ field }) => <TimingsEditor value={field.value as never} onChange={field.onChange} errors={formState.errors.timings as never} />} />
      </div>
      <Field label="WhatsApp number" required hint="Customers tap to chat with you." error={formState.errors.whatsapp?.message}>
        {(p) => <PrefixInput {...p} prefix="+91" type="tel" inputMode="tel" {...register('whatsapp')} />}
      </Field>
      <Field label="Landline" optional error={formState.errors.landline?.message}>
        {(p) => <Input {...p} icon={<Phone />} type="tel" inputMode="tel" {...register('landline')} />}
      </Field>
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} onBack={onBack} submitLabel={submitLabel} />
    </form>
  );
}
