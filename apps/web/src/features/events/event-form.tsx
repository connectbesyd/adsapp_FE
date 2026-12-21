'use client';

import {
  EVENT_CATEGORIES,
  EVENT_CATEGORY_LABELS,
  type EventCategory,
  EVENT_LIMITS,
  eventInputSchema,
  type EventInput,
  type EventPricing,
  type MyEvent,
  OFFER_PHOTOS,
} from '@adsapp/shared';
import {
  Badge,
  Button,
  Card,
  Chip,
  cn,
  DateTimeField,
  Field,
  Input,
  Notice,
  StickyActionBar,
  Switch,
  Textarea,
} from '@adsapp/ui';
import { ArrowRight, CalendarDays, Check, Eye, ImagePlus, Lock, MapPin, Store } from 'lucide-react';
import { type BaseSyntheticEvent, type CSSProperties, type ReactNode, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { LocationField, type PlacedAt } from '@/components/location-field';
import { PageHeader } from '@/components/page-header';
import { FRAME_RATIO } from '@/components/photo-frame';
import { eventWhen } from '@/features/events/event-views';
import { applyServerError } from '@/lib/forms';
import { plural, rupees, weekdayDate } from '@/lib/format';

/** Date-time values (`YYYY-MM-DDTHH:mm`) are India time; the API takes ISO with an offset. */
const toIso = (local: string) => (local ? `${local}:00+05:30` : '');
function toLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 16);
}

/** "3 hours", "2 hours 30 min", "2 days": how long the event runs, for the summary under the dates. */
function lengthOf(startsAt: string, endsAt: string): string {
  const mins = Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60_000);
  if (mins < 24 * 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return [h ? plural(h, 'hour') : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
  }
  return plural(Math.ceil(mins / (24 * 60)), 'day');
}

interface Values {
  title: string;
  description: string;
  category: EventCategory;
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
 *
 * Laid out as numbered steps (16 Dec 2026): photos, details, date and time,
 * place; each number turns into a tick once its part is filled in, and a
 * preview shows the event as it will look in "Events near you".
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
  const [photos, setPhotos] = useState<UploadedImage[]>(
    event?.images.length ? event.images : event?.poster ? [event.poster] : [],
  );
  // The feed's fixed frame (4:5), so the tiles show what the feed shows.
  const ratio = FRAME_RATIO;
  const [place, setPlace] = useState<PlacedAt>({
    location: event?.location ?? null,
    placeName: event?.placeName ?? '',
  });
  const form = useForm<Values>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      title: event?.title ?? '',
      description: event?.description ?? '',
      category: event?.category ?? 'other',
      startsAt: toLocal(event?.startsAt),
      endsAt: toLocal(event?.endsAt),
      tagMyShop: !!event?.shop,
      location: '',
      placeName: '',
      images: '',
    },
  });
  const { register, handleSubmit, formState, setError, clearErrors, control } = form;
  const [title, description, startsAt, endsAt] = useWatch({
    control,
    name: ['title', 'description', 'startsAt', 'endsAt'],
  });
  // `images`, `location` and `placeName` aren't registered inputs: an error set
  // on them stays until cleared by hand, and while it stays handleSubmit never
  // calls the submit function. Clear them before every submit and on change.
  const UNREGISTERED = ['images', 'location', 'placeName'] as const;
  const changePhotos = (next: (all: UploadedImage[]) => UploadedImage[]) => {
    clearErrors('images');
    setPhotos(next);
  };
  const changePlace = (next: PlacedAt) => {
    clearErrors(['location', 'placeName']);
    setPlace(next);
  };

  const submit = (pay: boolean) => (e?: BaseSyntheticEvent) => {
    clearErrors([...UNREGISTERED]);
    return handleSubmit(async (v) => {
      clearErrors();
      const body: EventInput = {
        title: v.title,
        description: v.description,
        category: v.category,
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
            if (place.location)
              setError('placeName', {
                message: place.placeName.trim()
                  ? `Use 2 to ${EVENT_LIMITS.PLACE_NAME_MAX} characters for the place name`
                  : 'Give the place a name, like “Town Hall, Kakkanad”',
              });
            continue;
          }
          // Plain words for the schema's own (title: 3 to TITLE_MAX after trimming, description: not empty).
          if (f === 'title') {
            setError('title', {
              message: v.title.trim()
                ? `Use 3 to ${EVENT_LIMITS.TITLE_MAX} characters for the title`
                : 'Give the event a title',
            });
            continue;
          }
          if (f === 'description') {
            setError('description', {
              message: v.description.trim() ? i.message : 'Tell people what the event is about',
            });
            continue;
          }
          if (f in v)
            setError(f as keyof Values, {
              message:
                f === 'startsAt' || f === 'endsAt'
                  ? i.message.includes('after')
                    ? i.message
                    : 'Pick a date and time'
                  : i.message,
            });
        }
        return;
      }
      try {
        await onSave(body, pay);
      } catch (err) {
        applyServerError(form, err);
      }
    })(e);
  };

  const canPay = (!event || event.state === 'draft') && !!pricing?.available;
  // Only when both are set and the end is after the start; the schema says what is wrong on save.
  const runs =
    startsAt && endsAt && Date.parse(toIso(endsAt)) > Date.parse(toIso(startsAt))
      ? { startsAt: toIso(startsAt), endsAt: toIso(endsAt) }
      : null;
  const fixed = locked ? (
    <Badge>
      <Lock className="size-3" aria-hidden /> Fixed
    </Badge>
  ) : undefined;

  return (
    <form noValidate onSubmit={submit(false)} className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title={event ? 'Edit event' : 'Post an event'}
        subtitle={
          event ? undefined : 'Fairs, sales, concerts, classes: show people nearby what is on.'
        }
        back={{ href: event ? '/events/mine' : '/events', label: 'Back' }}
      />
      {locked && (
        <Notice
          tone="info"
          icon={<Lock className="size-5" />}
          title="Paid — date and place are fixed"
        >
          You can still change the title, description and photos.
        </Notice>
      )}
      {(!event || event.state === 'draft') && <HowItWorks pricing={pricing} saved={!!event} />}

      <Step
        n={1}
        title="Photos"
        subtitle="A poster or flyer makes the best cover."
        done={photos.length > 0}
        aside={<Badge tone="primary">{`${photos.length} of ${OFFER_PHOTOS.MAX}`}</Badge>}
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] sm:items-start">
          {/*
            Tiles take the shape the feed gives every post: 4:5 (FRAME_RATIO), so what is cut here
            is what the feed cuts. Phones: the cover across the card, the other two side by side
            under it. From sm: a mosaic (cover left, two stacked right).
          */}
          <div
            className={'grid grid-cols-2 gap-2.5 sm:grid-cols-[2fr_1fr] sm:grid-rows-2'}
            style={{ '--r': String(ratio) } as CSSProperties}
          >
            {Array.from({ length: OFFER_PHOTOS.MAX }, (_, i) => {
              const photo = photos[i];
              const cover = i === 0;
              const tile = cover
                ? cn(
                    'col-span-2 sm:col-span-1 sm:row-span-2',
                    photo ? 'aspect-(--r)' : 'aspect-[3/2] sm:aspect-(--r)',
                  )
                : cn(
                    'min-h-0 aspect-(--r) sm:aspect-auto',
                    photos.length === 0 && 'hidden sm:block',
                  );
              if (photo)
                return (
                  <div key={photo.key} className={cn('relative', tile)}>
                    <ImageField
                      label={cover ? 'Cover photo' : `Photo ${i + 1}`}
                      labelHidden
                      aspect="fill"
                      value={photo}
                      onChange={(x) =>
                        changePhotos((all) =>
                          x ? all.map((y, j) => (j === i ? x : y)) : all.filter((_, j) => j !== i),
                        )
                      }
                      upload={upload}
                    />
                    {cover && (
                      <Badge
                        tone="solid"
                        className="pointer-events-none absolute top-2 left-2 shadow"
                      >
                        Cover
                      </Badge>
                    )}
                  </div>
                );
              // Every empty tile adds a photo; it fills the next free place, so the first one is always the cover.
              return (
                <div key={`empty-${i}`} className={tile}>
                  <ImageField
                    label={cover ? 'Add cover photo' : 'Add another photo'}
                    labelHidden
                    aspect="fill"
                    value={null}
                    error={cover ? formState.errors.images?.message : undefined}
                    placeholder={
                      cover ? (
                        <span className="flex flex-col gap-0.5">
                          <span>Add cover photo</span>
                          <span className="text-xs font-normal">JPG, PNG or WebP</span>
                        </span>
                      ) : (
                        'Add photo'
                      )
                    }
                    onChange={(x) =>
                      x &&
                      changePhotos((all) => (all.length < OFFER_PHOTOS.MAX ? [...all, x] : all))
                    }
                    upload={upload}
                  />
                </div>
              );
            })}
          </div>
          <ul className="text-muted flex flex-col gap-2.5 text-sm sm:pt-1">
            <Tip>Up to {OFFER_PHOTOS.MAX} photos. The first one is the cover.</Tip>
            <Tip>Every photo shows in the cover's shape, as in the feed.</Tip>
            <Tip>To change the cover, remove it; the next photo moves up.</Tip>
          </ul>
        </div>
      </Step>

      <Step
        n={2}
        title="Details"
        subtitle="Tell people what is happening."
        done={!!title.trim() && !!description.trim()}
      >
        <Field
          label="Title"
          required
          error={formState.errors.title?.message}
          hint={<Counter n={title.length} max={EVENT_LIMITS.TITLE_MAX} />}
        >
          {(p) => (
            <Input
              {...p}
              maxLength={EVENT_LIMITS.TITLE_MAX}
              placeholder="Christmas fair at Town Hall"
              {...register('title')}
            />
          )}
        </Field>
        <Field
          label="About the event"
          required
          error={formState.errors.description?.message}
          hint={<Counter n={description.length} max={EVENT_LIMITS.DESCRIPTION_MAX} />}
        >
          {(p) => (
            <Textarea
              {...p}
              rows={5}
              maxLength={EVENT_LIMITS.DESCRIPTION_MAX}
              placeholder="What is on, who it is for, entry fee or free, what to bring…"
              {...register('description')}
            />
          )}
        </Field>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Type of event</legend>
              <div className="flex flex-wrap gap-2">
                {EVENT_CATEGORIES.map((c) => (
                  <Chip key={c} selected={field.value === c} onClick={() => field.onChange(c)}>
                    {EVENT_CATEGORY_LABELS[c]}
                  </Chip>
                ))}
              </div>
              <span className="text-muted text-sm">
                Shown as a tag on the event. You can change it later.
              </span>
            </fieldset>
          )}
        />
        {isOwner && (
          <Controller
            control={control}
            name="tagMyShop"
            render={({ field }) => (
              <div className="rounded-control border-line flex items-center gap-3 border px-3.5 py-1.5">
                <span className="bg-accent-soft text-accent-ink flex size-9 shrink-0 items-center justify-center rounded-full">
                  <Store className="size-[18px]" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Show on my shop's page"
                    description="People who visit your shop see it too."
                  />
                </div>
              </div>
            )}
          />
        )}
      </Step>

      <Step
        n={3}
        title="Date and time"
        subtitle={
          locked
            ? 'Fixed once paid.'
            : pricing
              ? `It can run for up to ${plural(pricing.maxDays, 'day')}.`
              : 'When it starts and ends.'
        }
        done={!!startsAt && !!endsAt}
        aside={fixed}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts" required error={formState.errors.startsAt?.message}>
            {(p) => (
              <Controller
                control={control}
                name="startsAt"
                render={({ field }) => (
                  <DateTimeField
                    {...p}
                    {...field}
                    timeLabel="Start time"
                    defaultTime="18:00"
                    disabled={locked}
                  />
                )}
              />
            )}
          </Field>
          <Field label="Ends" required error={formState.errors.endsAt?.message}>
            {(p) => (
              <Controller
                control={control}
                name="endsAt"
                render={({ field }) => (
                  <DateTimeField
                    {...p}
                    {...field}
                    timeLabel="End time"
                    defaultTime="21:00"
                    disabled={locked}
                  />
                )}
              />
            )}
          </Field>
        </div>
        {runs && (
          <p className="rounded-control bg-primary-soft text-primary-ink flex items-start gap-2.5 px-3.5 py-2.5 text-sm font-medium">
            <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {eventWhen(runs.startsAt, runs.endsAt)} · {lengthOf(runs.startsAt, runs.endsAt)}
            </span>
          </p>
        )}
      </Step>

      <Step
        n={4}
        title="Place"
        subtitle="Pin it so people nearby can find it."
        done={!!place.location && place.placeName.trim().length >= 2}
        aside={fixed}
      >
        <LocationField
          label="Where is it?"
          value={place}
          onChange={changePlace}
          disabled={locked}
          error={formState.errors.location?.message}
          nameError={formState.errors.placeName?.message}
          nameMax={EVENT_LIMITS.PLACE_NAME_MAX}
        />
      </Step>

      <Preview cover={photos[0] ?? null} title={title} runs={runs} placeName={place.placeName} />

      <FormError errors={formState.errors} />
      <StickyActionBar>
        <Button
          type="submit"
          variant={canPay ? 'outline' : 'primary'}
          size="lg"
          className="flex-1"
          loading={formState.isSubmitting}
        >
          {event ? 'Save changes' : 'Save draft'}
        </Button>
        {canPay && pricing && (
          <Button
            size="lg"
            className="flex-[2]"
            loading={formState.isSubmitting}
            onClick={() => void submit(true)()}
          >
            Save and pay {rupees(pricing.priceWithGst)}
          </Button>
        )}
      </StickyActionBar>
    </form>
  );
}

/** One numbered part of the form; the number becomes a tick once it is filled in. */
function Step({
  n,
  title,
  subtitle,
  done,
  aside,
  children,
}: {
  n: number;
  title: string;
  subtitle: string;
  done: boolean;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-5 p-4 sm:p-6">
      <header className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-200',
            done ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary-ink',
          )}
          aria-hidden
        >
          {done ? <Check className="size-4" strokeWidth={3} /> : n}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-base font-semibold">
            <span className="sr-only">Step {n}: </span>
            {title}
            {done && <span className="sr-only"> (done)</span>}
          </h2>
          <p className="text-muted text-sm">{subtitle}</p>
        </div>
        {aside}
      </header>
      {children}
    </Card>
  );
}

function Tip({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <Check className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

function Counter({ n, max }: { n: number; max: number }) {
  return (
    <span className={cn('block text-right text-xs tabular-nums', n >= max && 'text-warning')}>
      {n} / {max}
    </span>
  );
}

/**
 * Draft → pay → live, with the price. A saved draft shows the first step done.
 * White text on solid Royal Blue (4.6:1), the same in light and dark.
 */
function HowItWorks({ pricing, saved }: { pricing: EventPricing | null; saved: boolean }) {
  const open = pricing?.available ?? false;
  const steps = [
    'Save a draft',
    open && pricing ? `Pay ${rupees(pricing.priceWithGst)}` : 'Pay',
    'Goes live',
  ];
  return (
    <section
      aria-labelledby="event-how"
      className="rounded-card bg-primary relative overflow-hidden p-5 text-white sm:p-6"
    >
      <span
        className="pointer-events-none absolute -top-16 -right-16 size-36 rounded-full bg-white/10"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute -right-6 -bottom-20 hidden size-32 rounded-full bg-white/10 sm:block"
        aria-hidden
      />
      <div className="relative flex flex-col gap-3 pr-12 sm:pr-28">
        <h2 id="event-how" className="text-base font-semibold sm:text-xl">
          Get people to your event
        </h2>
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
          {steps.map((s, i) => {
            const done = saved && i === 0;
            return (
              <li key={s} className="flex items-center gap-1.5">
                <span className="flex items-center gap-2 rounded-full bg-black/20 py-1 pr-3 pl-1 text-sm font-medium">
                  <span className="text-primary flex size-6 items-center justify-center rounded-full bg-white text-xs font-bold">
                    {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i + 1}
                  </span>
                  {s}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
                {i < steps.length - 1 && <ArrowRight className="size-4 shrink-0" aria-hidden />}
              </li>
            );
          })}
        </ol>
        <p className="text-sm">
          {!pricing
            ? 'Only you see a draft until it is paid for.'
            : open
              ? `Incl. GST. Only you see the draft until it is paid for; then it can run for up to ${plural(pricing.maxDays, 'day')}.`
              : 'Posting events opens soon. Save a draft now and pay once it opens.'}
        </p>
      </div>
    </section>
  );
}

/** "Sat, 21 Nov – Sun, 22 Nov", or one date: like the "Events near you" list. */
function eventDays(startsAt: string, endsAt: string): string {
  const start = weekdayDate(startsAt);
  const end = weekdayDate(endsAt);
  return start === end ? start : `${start} – ${end}`;
}

/** The event as it will show in "Events near you", filled in as the form is. */
function Preview({
  cover,
  title,
  runs,
  placeName,
}: {
  cover: UploadedImage | null;
  title: string;
  runs: { startsAt: string; endsAt: string } | null;
  placeName: string;
}) {
  const missing = 'text-muted font-normal italic';
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <Eye className="text-muted size-4" aria-hidden />
        <h2 className="text-base font-semibold">Preview</h2>
        <span className="text-muted text-sm">How it shows in “Events near you”</span>
      </div>
      <div className="rounded-control border-line bg-subtle/60 flex gap-3 border p-3">
        <span className="bg-primary-soft text-primary-ink flex aspect-[3/4] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[8px]">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview or CDN
            <img src={cover.url} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-5" aria-hidden />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
          <span
            className={cn(
              'line-clamp-2 leading-snug font-semibold break-words',
              !title.trim() && missing,
            )}
          >
            {title.trim() || 'Your event title'}
          </span>
          <span className="text-muted flex items-center gap-1.5 text-xs">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden />
            <span className={cn(!runs && missing)}>
              {runs ? eventDays(runs.startsAt, runs.endsAt) : 'Date'}
            </span>
          </span>
          <span className="text-muted flex items-center gap-1.5 text-xs">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className={cn('truncate', !placeName.trim() && missing)}>
              {placeName.trim() || 'Place'}
            </span>
          </span>
        </span>
      </div>
    </Card>
  );
}
