'use client';

import { EVENT_LIMITS, eventInputSchema, type EventInput, type EventPricing, type MyEvent, OFFER_PHOTOS } from '@adsapp/shared';
import { Button, Card, Checkbox, DateTimeField, Field, Input, Notice, Textarea } from '@adsapp/ui';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { LocationField, type PlacedAt } from '@/components/location-field';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { rupees } from '@/lib/format';

/** Date-time values (`YYYY-MM-DDTHH:mm`) are India time; the API takes ISO with an offset. */
const toIso = (local: string) => (local ? `${local}:00+05:30` : '');
function toLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 16);
}

interface Values {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  tagMyShop: boolean;
  /** Place errors land here. */
  location: string;
  placeName: string;
  images: string;
}

/**
 * Post or edit an event (U-31, U-32). It is saved as a draft that only the
 * poster sees; paying makes it live. Once paid, the server locks the dates and
 * the place (EVENT_LOCKED) — the form shows them read-only from `paid`.
 */
export function EventForm({
  event,
  pricing,
  isOwner,
  upload,
  onSave,
}: {
  event: MyEvent | null;
  pricing: EventPricing | null;
  /** Shop owners may show the event on their shop page. */
  isOwner: boolean;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  /** `pay` = save, then open the payment. */
  onSave: (body: EventInput, pay: boolean) => Promise<void>;
}) {
  const locked = event?.paid ?? false;
  const [photos, setPhotos] = useState<UploadedImage[]>(event?.images.length ? event.images : event?.poster ? [event.poster] : []);
  const [place, setPlace] = useState<PlacedAt>({ location: event?.location ?? null, placeName: event?.placeName ?? '' });
  const form = useForm<Values>({
    defaultValues: {
      title: event?.title ?? '',
      description: event?.description ?? '',
      startsAt: toLocal(event?.startsAt),
      endsAt: toLocal(event?.endsAt),
      tagMyShop: !!event?.shop,
      location: '',
      placeName: '',
      images: '',
    },
  });
  const { register, handleSubmit, formState, setError, clearErrors, control } = form;

  const submit = (pay: boolean) =>
    handleSubmit(async (v) => {
      clearErrors();
      const body: EventInput = {
        title: v.title,
        description: v.description,
        startsAt: toIso(v.startsAt),
        endsAt: toIso(v.endsAt),
        location: place.location ?? { lat: NaN, lng: NaN },
        placeName: place.placeName,
        images: photos.map((p) => p.key),
        tagMyShop: isOwner ? v.tagMyShop : false,
      };
      // Quick feedback with the API's own schema; the server checks it all again.
      const r = eventInputSchema.safeParse(body);
      if (!r.success || !place.location || photos.length === 0) {
        if (!place.location) setError('location', { message: 'Choose where the event happens' });
        if (photos.length === 0) setError('images', { message: 'Add at least one photo' });
        for (const i of r.success ? [] : r.error.issues) {
          const f = String(i.path[0] ?? '');
          if (f === 'location') continue;
          if (f === 'placeName') {
            if (place.location) setError('placeName', { message: place.placeName.trim() ? `Use 2 to ${EVENT_LIMITS.PLACE_NAME_MAX} characters for the place name` : 'Give the place a name, like “Town Hall, Kakkanad”' });
            continue;
          }
          if (f in v) setError(f as keyof Values, { message: f === 'startsAt' || f === 'endsAt' ? (i.message.includes('after') ? i.message : 'Pick a date and time') : i.message });
        }
        return;
      }
      try {
        await onSave(body, pay);
      } catch (e) {
        applyServerError(form, e);
      }
    });

  return (
    <form noValidate onSubmit={submit(false)} className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={event ? 'Edit event' : 'Post an event'} back={{ href: event ? '/events/mine' : '/events', label: 'Back' }} />
      {locked && (
        <Notice tone="info" icon={<Lock className="size-5" />} title="Paid — date and place are fixed">
          You can still change the title, description and photos.
        </Notice>
      )}
      {!event && pricing && (
        <Notice tone={pricing.available ? 'info' : 'warning'}>
          {pricing.available
            ? `Posting an event costs ${rupees(pricing.priceWithGst)} incl. GST. Save it as a draft first; it goes live once paid. It can run for up to ${pricing.maxDays} days.`
            : 'Posting events opens soon. You can save a draft now and pay once it opens.'}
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
                onChange={(x) => setPhotos((all) => (x ? all.map((y, j) => (j === i ? x : y)) : all.filter((_, j) => j !== i)))}
                upload={upload}
              />
            ))}
            {photos.length < OFFER_PHOTOS.MAX && <ImageField label={photos.length === 0 ? 'Cover' : 'Add'} aspect="portrait" value={null} onChange={(x) => x && setPhotos((all) => [...all, x])} upload={upload} />}
          </div>
          {formState.errors.images ? (
            <p role="alert" className="text-danger text-sm">
              {formState.errors.images.message}
            </p>
          ) : (
            <span className="text-muted text-sm">1 to 3 photos. The first is the cover.</span>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <Field label="Title" required error={formState.errors.title?.message}>
            {(p) => <Input {...p} maxLength={EVENT_LIMITS.TITLE_MAX} placeholder="Christmas fair at Town Hall" {...register('title')} />}
          </Field>
          <Field label="About the event" required error={formState.errors.description?.message}>
            {(p) => <Textarea {...p} rows={5} maxLength={EVENT_LIMITS.DESCRIPTION_MAX} {...register('description')} />}
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Starts" required error={formState.errors.startsAt?.message}>
              {(p) => <Controller control={control} name="startsAt" render={({ field }) => <DateTimeField {...p} {...field} timeLabel="Start time" defaultTime="18:00" disabled={locked} />} />}
            </Field>
            <Field label="Ends" required error={formState.errors.endsAt?.message}>
              {(p) => <Controller control={control} name="endsAt" render={({ field }) => <DateTimeField {...p} {...field} timeLabel="End time" defaultTime="21:00" disabled={locked} />} />}
            </Field>
          </div>
          <LocationField value={place} onChange={setPlace} disabled={locked} error={formState.errors.location?.message} nameError={formState.errors.placeName?.message} nameMax={EVENT_LIMITS.PLACE_NAME_MAX} />
          {isOwner && <Checkbox label="Show this event on my shop's page" {...register('tagMyShop')} />}
        </div>
      </Card>
      <FormError errors={formState.errors} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="submit" variant="outline" size="lg" loading={formState.isSubmitting}>
          {event ? 'Save changes' : 'Save draft'}
        </Button>
        {(!event || event.state === 'draft') && pricing?.available && (
          <Button size="lg" loading={formState.isSubmitting} onClick={() => void submit(true)()}>
            Save and pay {rupees(pricing.priceWithGst)}
          </Button>
        )}
      </div>
    </form>
  );
}
