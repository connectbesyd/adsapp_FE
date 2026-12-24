'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import {
  type Category,
  DEFAULT_SHOP_TIMINGS,
  type OwnerShop,
  type PinFarDetails,
  pinFarDetailsSchema,
  placeLabel,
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
import { Button, Card, Field, FieldError, FieldLabel, Input, Notice, PrefixInput, StickyActionBar, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { AlignLeft, Crosshair, Landmark, UserPlus } from 'lucide-react';
import { MapPin, Phone, Store } from '@/components/solid-icons';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { CategorySelect } from '@/components/category-select';
import { FormError } from '@/components/form-error';
import { ImageField, PhotoGrid, type UploadedImage } from '@/components/image-field';
import { MapPin as MapPinPicker, mapsAvailable } from '@/components/map-pin';
import { PlaceSearch } from '@/components/place-search';
import { applyServerError } from '@/lib/forms';
import { currentPosition } from '@/lib/location';
import { asMedia, type ShopDraft } from './shop-preview';
import { TimingsEditor } from './timings-editor';

export type Upload = (kind: 'logo' | 'signboard' | 'banner' | 'photo', file: File, onProgress: (f: number) => void) => Promise<string>;

/** The line beside the Save button: the wizard says it saves step by step; Shop profile overrides it. */
export const StepNoteContext = createContext('Saved after every step. You can change it all later.');

/** One card of a shop form: a bold title, a line on why it matters, then the fields. */
export function FormSection({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-ink text-[17px] font-extrabold">{title}</h2>
        {subtitle && <p className="text-muted text-sm">{subtitle}</p>}
      </div>
      {children}
    </Card>
  );
}

/** The sticky bar under a shop form: the note, Back, any extra button, Save. */
export function StepActions({ busy, onBack, submitLabel = 'Save and continue', extra, disabled }: { busy: boolean; onBack?: () => void; submitLabel?: string; extra?: ReactNode; disabled?: boolean }) {
  const note = useContext(StepNoteContext);
  return (
    <StickyActionBar className="flex-wrap items-center">
      <p className="text-muted hidden flex-1 text-sm md:block">{note}</p>
      <div className="flex flex-1 items-center gap-3 md:flex-none">
        {onBack && (
          <Button variant="outline" onClick={onBack} disabled={busy}>
            Back
          </Button>
        )}
        {extra}
        <Button type="submit" className="ml-auto" size="lg" loading={busy} disabled={disabled}>
          {submitLabel}
        </Button>
      </div>
    </StickyActionBar>
  );
}

/** Step 1 — name, category (picker with pictures), description; logo once the shop exists. */
export function BasicsStep({
  shop,
  categories,
  upload,
  onSubmit,
  submitLabel,
  onDraft,
}: {
  shop: OwnerShop | null;
  categories: Category[];
  upload: Upload;
  /** Gets the unsaved values as they are typed, for the live preview. Keep it stable (useCallback). */
  onDraft?: (d: ShopDraft) => void;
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
  const [name, categoryId, description] = useWatch({ control, name: ['name', 'categoryId', 'description'] });
  // A category suspended after the shop picked it isn't in the active list; keep showing it so it stays selected.
  const choices = shop?.category && !categories.some((c) => c.id === shop.category!.id) ? [...categories, shop.category] : categories;
  const picked = choices.find((c) => c.id === categoryId);
  const [catSlug, catName] = [picked?.slug, picked?.name];
  useEffect(() => {
    onDraft?.({
      name: name ?? '',
      description: description?.trim() || null,
      category: catSlug && catName ? { slug: catSlug, name: catName } : null,
      ...(shop ? { logo: asMedia(logo) } : {}),
    });
  }, [onDraft, name, description, catSlug, catName, logo, shop]);
  return (
    <form
      noValidate
      className="flex flex-col gap-4 sm:gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          const { referralCode, ...basics } = v;
          await onSubmit(shop ? { ...basics, logo: logo?.key ?? null } : { ...basics, logo: null, referralCode });
        } catch (e) {
          applyServerError(form, e, { SHOP_ALREADY_EXISTS: 'You already have a shop. Open your dashboard instead.' });
        }
      })}
    >
      <FormSection title="Who you are" subtitle="Helps nearby customers recognise and find your shop.">
      <Field label="Shop name" required hint="How customers find you in search." error={formState.errors.name?.message}>
        {(p) => <Input {...p} icon={<Store />} maxLength={80} autoComplete="organization" {...register('name')} />}
      </Field>
      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <Field label="Category" required hint="Pick the one that fits what you sell best." error={fieldState.error ? 'Pick the category that fits what you sell best.' : undefined}>
            {(p) => <CategorySelect {...p} categories={choices} value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} />}
          </Field>
        )}
      />
      <Field label="Short description" optional hint="Say what you sell. Shows under your name everywhere." counter={`${(description ?? '').length} / 500`} error={formState.errors.description?.message}>
        {(p) => <Textarea {...p} icon={<AlignLeft />} rows={3} maxLength={500} placeholder="Fresh cakes, puffs and snacks baked every morning." {...register('description')} />}
      </Field>
      {shop ? (
        <ImageField label="Logo" optional hint="Makes your posts easy to spot. A square picture works best." value={logo} onChange={setLogo} upload={(f, p) => upload('logo', f, p)} className="max-w-40" />
      ) : (
        <p className="text-sm text-muted">You can add a logo after this step.</p>
      )}
      </FormSection>
      {!shop && (
        <FormSection title="Referred by someone?" subtitle="Only if someone told you about Adsapp.">
          <Field label="Referral code" optional hint="Type their code. You can't change it later." error={formState.errors.referralCode?.message}>
            {(p) => <Input icon={<UserPlus />} {...p} maxLength={REFERRAL_CODE_MAX} autoComplete="off" autoCapitalize="characters" spellCheck={false} className="uppercase" {...register('referralCode')} />}
          </Field>
        </FormSection>
      )}
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} submitLabel={submitLabel} />
    </form>
  );
}

/** Step 2 — the pin (GPS or map) and the address; the area comes from the pin, on the server. */
export function LocationStep({ shop, onSubmit, onBack, submitLabel, onDraft }: { shop: OwnerShop; onSubmit: (v: ShopLocationInput) => Promise<void>; onBack?: () => void; submitLabel?: string; onDraft?: (d: ShopDraft) => void }) {
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  /** The pin was put at the middle of a searched area: it still needs a drag. */
  const [rough, setRough] = useState(false);
  /** The server says the pin is far from the PIN code; gone once either changes. */
  const [far, setFar] = useState<PinFarDetails | null>(null);
  const pinCard = useRef<HTMLDivElement>(null);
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
  const { register, handleSubmit, formState, setValue, setFocus, control } = form;
  const [lat, lng, addressLine, landmark, pincode] = useWatch({ control, name: ['lat', 'lng', 'addressLine', 'landmark', 'pincode'] });
  const pinned = Number.isFinite(lat) && Number.isFinite(lng);
  useEffect(() => {
    onDraft?.({
      location: pinned ? { lat, lng } : null,
      addressLine: addressLine?.trim() || null,
      landmark: landmark?.trim() || null,
      pincode: pincode?.trim() || null,
    });
  }, [onDraft, pinned, lat, lng, addressLine, landmark, pincode]);

  async function gps() {
    setLocating(true);
    setGpsError(null);
    try {
      const p = await currentPosition();
      setValue('lat', p.lat, { shouldValidate: true });
      setValue('lng', p.lng, { shouldValidate: true });
      setAccuracy(p.accuracy);
      setRough(false);
      setFar(null);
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
    setFar(null);
  }

  const save = (confirmPinFar: boolean) =>
    handleSubmit(async (v) => {
      setFar(null);
      try {
        await onSubmit(confirmPinFar ? { ...v, confirmPinFar } : v);
      } catch (e) {
        const details = isApiError(e, 'PIN_FAR_FROM_PINCODE') ? pinFarDetailsSchema.safeParse(e.details) : null;
        if (details?.success) setFar(details.data);
        else applyServerError(form, e);
      }
    });

  /** Back to the pin; without a map the only way to set it is GPS, so ask for it at once. */
  function fixPin() {
    pinCard.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!mapsAvailable()) void gps();
  }

  return (
    <form noValidate className="flex flex-col gap-4 sm:gap-5" onSubmit={(e) => void save(false)(e)}>
      <div ref={pinCard}>
      <FormSection
        title="Where is your shop?"
        subtitle={mapsAvailable() ? 'Stand at your shop and tap the button, or find your area and drag the pin onto your shop.' : 'Stand at your shop and tap the button. Customers find you by this pin.'}
      >
      <div className="flex flex-col gap-3">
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
      </FormSection>
      </div>
      <FormSection title="Address" subtitle="Shown on your shop page, so people can walk in.">
      <Field label="Address" required hint="Building, street — as customers would find it." error={formState.errors.addressLine?.message}>
        {(p) => <Input {...p} icon={<MapPin />} maxLength={200} autoComplete="street-address" {...register('addressLine')} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Landmark" optional hint="Helps people find you, e.g. “Opp. bus stand”." error={formState.errors.landmark?.message}>
          {(p) => <Input icon={<Landmark />} {...p} maxLength={100} {...register('landmark')} />}
        </Field>
        <Field label="PIN code" required error={formState.errors.pincode?.message}>
          {(p) => <Input icon={<MapPin />} {...p} inputMode="numeric" maxLength={6} autoComplete="postal-code" {...register('pincode', { onChange: () => setFar(null) })} />}
        </Field>
      </div>
      </FormSection>
      {far && (
        <Notice tone="warning" title="Your pin and PIN code don’t match">
          <p>
            Your pin is {far.pinPlace ? `near ${placeLabel(far.pinPlace)}` : `about ${far.distanceKm} km away`}, but PIN code {far.pincodePlace.pincode} is {placeLabel(far.pincodePlace)}. Which one is wrong?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" loading={locating} disabled={formState.isSubmitting} onClick={fixPin}>
              Set the pin again
            </Button>
            <Button size="sm" variant="outline" disabled={formState.isSubmitting} onClick={() => setFocus('pincode', { shouldSelect: true })}>
              Change PIN code
            </Button>
            <Button size="sm" variant="ghost" disabled={formState.isSubmitting} onClick={() => void save(true)()}>
              Both are right, save anyway
            </Button>
          </div>
        </Notice>
      )}
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} onBack={onBack} submitLabel={submitLabel} />
    </form>
  );
}

/** Step 3 — all optional: shop-front photo, banner, up to 8 more (the step can be skipped). */
export function PhotosStep({ shop, upload, onSubmit, onBack, onSkip, submitLabel, onDraft }: { shop: OwnerShop; upload: Upload; onSubmit: (v: ShopPhotosInput) => Promise<void>; onBack?: () => void; onSkip?: () => void; submitLabel?: string; onDraft?: (d: ShopDraft) => void }) {
  const [front, setFront] = useState<UploadedImage | null>(shop.signboardPhoto);
  const [banner, setBanner] = useState<UploadedImage | null>(shop.bannerImage);
  const [photos, setPhotos] = useState<UploadedImage[]>(shop.photos);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    onDraft?.({ signboardPhoto: asMedia(front), bannerImage: asMedia(banner), photos: photos.flatMap((p) => asMedia(p) ?? []) });
  }, [onDraft, front, banner, photos]);

  return (
    <form
      className="flex flex-col gap-4 sm:gap-5"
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
      <FormSection title="Your shop front" subtitle="Optional, but shops with a clear shop-front photo get more visits. You can add them later too.">
      <ImageField label="Shop-front photo" optional hint="Take it with the name board visible." camera aspect="wide" value={front} onChange={setFront} upload={(f, p) => upload('signboard', f, p)} />
      <ImageField label="Banner for the top of your shop page" optional hint="Without a banner, the shop-front photo goes at the top." aspect="wide" value={banner} onChange={setBanner} upload={(f, p) => upload('banner', f, p)} />
      </FormSection>
      <FormSection title="More photos" subtitle="Inside the shop, your counter, things you sell.">
      <PhotoGrid label="Photos" optional cover={false} max={SHOP_LIMITS.MAX_PHOTOS} photos={photos} onChange={setPhotos} upload={(f, p) => upload('photo', f, p)} hint="JPG, PNG or WebP." />
      </FormSection>
      {error && <Notice tone="danger">{error}</Notice>}
      <StepActions busy={busy} onBack={onBack} submitLabel={submitLabel} extra={onSkip && <Button variant="ghost" onClick={onSkip} disabled={busy}>Skip for now</Button>} />
    </form>
  );
}

/** Step 4 — opening hours, WhatsApp (prefilled from the verified phone), landline. */
export function ContactStepForm({ shop, ownerPhone, onSubmit, onBack, submitLabel, onDraft }: { shop: OwnerShop; ownerPhone: string | null; onSubmit: (v: ShopContactInput) => Promise<void>; onBack?: () => void; submitLabel?: string; onDraft?: (d: ShopDraft) => void }) {
  const form = useForm<ShopContactInput>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(shopContactSchema),
    defaultValues: {
      timings: shop.timings ?? DEFAULT_SHOP_TIMINGS,
      whatsapp: (shop.whatsapp ?? ownerPhone ?? '').replace(/^\+91/, ''),
      landline: shop.landline ?? '',
    },
  });
  const { register, handleSubmit, formState, control } = form;
  const [timings, whatsapp, landline] = useWatch({ control, name: ['timings', 'whatsapp', 'landline'] });
  // The hours as text: a stable key, so the preview updates only when they change.
  const hours = JSON.stringify(timings ?? null);
  useEffect(() => {
    const digits = (whatsapp ?? '').replace(/\D/g, '');
    onDraft?.({
      timings: JSON.parse(hours) as ShopDraft['timings'],
      whatsapp: digits ? `+91${digits.slice(-10)}` : null,
      landline: landline?.trim() || null,
    });
  }, [onDraft, hours, whatsapp, landline]);
  return (
    <form
      noValidate
      className="flex flex-col gap-4 sm:gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <FormSection title="Opening hours" subtitle="Your page shows today's hours and whether you're open now.">
      <div className="flex flex-col gap-2">
        <FieldLabel required>Opening hours</FieldLabel>
        <Controller control={control} name="timings" render={({ field }) => <TimingsEditor value={field.value as never} onChange={field.onChange} errors={formState.errors.timings as never} />} />
      </div>
      </FormSection>
      <FormSection title="How customers reach you" subtitle="These add Call and WhatsApp buttons to your shop page.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="WhatsApp number" required hint="Customers tap to chat with you." error={formState.errors.whatsapp?.message}>
          {(p) => <PrefixInput {...p} prefix="+91" type="tel" inputMode="tel" {...register('whatsapp')} />}
        </Field>
        <Field label="Landline" optional hint="Shown as a Call button." error={formState.errors.landline?.message}>
          {(p) => <Input {...p} icon={<Phone />} type="tel" inputMode="tel" {...register('landline')} />}
        </Field>
      </div>
      </FormSection>
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} onBack={onBack} submitLabel={submitLabel} />
    </form>
  );
}
