'use client';

import { type DeliverySettings, shopDeliverySchema, type ShopDeliveryInput } from '@adsapp/shared';
import { Badge, Button, Card, Divider, Field, FieldError, FieldHint, FieldLabel, PrefixInput, Presets, StickyActionBar, SuffixInput, Switch, TimeSelect, cn } from '@adsapp/ui';
import { Banknote, IndianRupee, Receipt, Timer } from 'lucide-react';
import { Bike, Clock, MapPin } from '@/components/solid-icons';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import type { ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { clock, date, rupees } from '@/lib/format';

interface FormValues {
  enabled: boolean;
  radiusKm: string;
  fee: string;
  minOrderValue: string;
  freeDeliveryAbove: string;
  timeMinMinutes: string;
  timeMaxMinutes: string;
  open: string;
  close: string;
}

const DISTANCES = [2, 3, 5, 10].map((km) => ({ value: String(km), label: `${km} km` }));
const FEES = [0, 20, 30, 50].map((r) => ({ value: String(r), label: r === 0 ? 'Free' : `₹${r}` }));
const TIMES: [number, number][] = [[15, 30], [30, 60], [45, 90], [60, 120]];

/** 30, 60 → "30–60 min"; 60, 120 → "1–2 hours". */
function timeRange(min: number, max: number): string {
  if (min % 60 === 0 && max % 60 === 0) return `${min / 60}–${max / 60} hour${max > 60 ? 's' : ''}`;
  return `${min}–${max} min`;
}

/** Section card with a tinted icon tile, title and one line under it (owner's design, 21 Dec 2026). */
function Section({ icon, tint, title, subtitle, children }: { icon: ReactNode; tint: string; title: string; subtitle: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-5 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <span aria-hidden className={cn('flex size-10 shrink-0 items-center justify-center rounded-[12px] [&_svg]:size-5', tint)}>
          {icon}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-ink text-[17px] font-extrabold">{title}</h2>
          <p className="text-muted text-sm">{subtitle}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

/**
 * Delivery settings (§4): open only while the shop's package includes
 * Delivery (the API still calls it `addon`); without it they are kept but
 * paused. The server refuses saves without it (DELIVERY_ADDON_REQUIRED).
 * Layout from the owner's "Home delivery" mockup (21 Dec 2026): section cards,
 * preset chips, and a "What customers see" card that follows the edits.
 */
export function DeliveryView({ settings, onSave }: { settings: DeliverySettings; onSave: (v: ShopDeliveryInput) => Promise<void> }) {
  const { addon } = settings;
  const canBuy = useCanBuy();
  const rupee = (p: number | null) => (p == null ? '' : String(p / 100));
  const form = useForm<FormValues>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      enabled: settings.enabled,
      radiusKm: settings.radiusM ? String(settings.radiusM / 1000) : '5',
      fee: rupee(settings.fee ?? 0),
      minOrderValue: rupee(settings.minOrderValue),
      freeDeliveryAbove: rupee(settings.freeDeliveryAbove),
      timeMinMinutes: String(settings.timeMinMinutes ?? 30),
      timeMaxMinutes: String(settings.timeMaxMinutes ?? 60),
      // The design always asks for delivery hours; a shop that had none gets 9 AM – 9 PM to start.
      open: settings.hours?.open ?? '09:00',
      close: settings.hours?.close ?? '21:00',
    },
  });
  const { register, handleSubmit, formState, control, setError, setValue } = form;
  const v = useWatch({ control });
  const paise = (s: string) => (s.trim() === '' ? null : Math.round(Number(s) * 100));
  const set = (name: keyof FormValues, value: string) => setValue(name, value, { shouldDirty: true, shouldValidate: formState.isSubmitted });

  const submit = handleSubmit(async (f) => {
    const body: ShopDeliveryInput = {
      enabled: f.enabled,
      radiusM: Math.round(Number(f.radiusKm) * 1000),
      fee: paise(f.fee) ?? 0,
      minOrderValue: paise(f.minOrderValue),
      freeDeliveryAbove: paise(f.freeDeliveryAbove),
      timeMinMinutes: Number(f.timeMinMinutes),
      timeMaxMinutes: Number(f.timeMaxMinutes),
      hours: { open: f.open, close: f.close },
    };
    const r = shopDeliverySchema.safeParse(body);
    if (!r.success) {
      const map: Record<string, keyof FormValues> = { radiusM: 'radiusKm', hours: 'close' };
      for (const i of r.error.issues) {
        const key = String(i.path[0]);
        const field = map[key] ?? (key in f ? (key as keyof FormValues) : 'root.server' as keyof FormValues);
        setError(field, { message: key === 'radiusM' ? 'From 0.5 to 30 km' : i.message });
      }
      return;
    }
    try {
      await onSave(body);
      form.reset(f);
    } catch (e) {
      applyServerError(form, e);
    }
  });

  // Time chips; a saved time that isn't one of them (e.g. 30–45) stays as its own chip.
  const tMin = Number(v.timeMinMinutes);
  const tMax = Number(v.timeMaxMinutes);
  const times = TIMES.some(([a, b]) => a === tMin && b === tMax) || !tMin || !tMax ? TIMES : [[tMin, tMax] as [number, number], ...TIMES];
  const timeError = formState.errors.timeMaxMinutes?.message ?? formState.errors.timeMinMinutes?.message;

  // What customers see, from the unsaved edits.
  const fee = paise(v.fee ?? '') ?? 0;
  const freeAbove = paise(v.freeDeliveryAbove ?? '');
  const minOrder = paise(v.minOrderValue ?? '');
  const preview = [
    { icon: <Timer className="text-warning" />, text: tMin && tMax ? `Arrives in ${timeRange(tMin, tMax)}` : null },
    { icon: <MapPin className="text-danger" />, text: Number(v.radiusKm) > 0 ? `Within ${Number(v.radiusKm)} km of the shop` : null },
    { icon: <Bike className="text-accent-strong" />, text: [fee ? `${rupees(fee)} delivery` : 'Free delivery', fee && freeAbove ? `free above ${rupees(freeAbove)}` : null].filter(Boolean).join(' · ') },
    { icon: <Receipt className="text-muted" />, text: minOrder ? `Minimum order ${rupees(minOrder)}` : null },
    { icon: <Banknote className="text-success" />, text: `Cash on delivery${v.open && v.close ? ` · ${clock(v.open)} – ${clock(v.close)}` : ''}` },
  ];

  const statusCard = (
    <Card className="flex flex-col gap-4 p-4 sm:p-6">
      <Controller
        control={control}
        name="enabled"
        render={({ field }) => (
          <Switch
            tone="success"
            icon={<Bike />}
            label={addon.active ? (field.value ? 'Taking delivery orders' : 'Delivery orders paused') : 'Home delivery'}
            description={addon.active ? (field.value ? 'Customers near you can order from home right now.' : "Customers can't order. Your settings are kept.") : canBuy ? 'Comes with packages that include Delivery.' : 'Not in your package.'}
            checked={addon.active && field.value}
            onChange={field.onChange}
            disabled={!addon.active}
          />
        )}
      />
      <Divider />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {addon.active ? (
          <>
            <Badge tone="success">Add-on active</Badge>
            {addon.activeUntil && <span className="text-muted">Paid until <b className="text-ink">{date(addon.activeUntil)}</b></span>}
          </>
        ) : (
          <>
            <Badge tone="neutral">Not active</Badge>
            <span className="text-muted min-w-0 flex-1">
              {!canBuy
                ? "Your package doesn't include home delivery."
                : addon.availableOnPlan
                  ? 'Take home-delivery orders with a package that includes Delivery.'
                  : 'Home-delivery orders come with packages that include Delivery.'}
              {settings.radiusM !== null && ' Your saved settings come back when it does.'}
            </span>
            <PackagesLink className="bg-primary hover:bg-primary-hover rounded-control inline-flex h-11 items-center justify-center px-4 font-semibold text-white">
              See packages
            </PackagesLink>
          </>
        )}
      </div>
    </Card>
  );

  const sections = (
    <fieldset disabled={!addon.active} className="flex min-w-0 flex-col gap-4 sm:gap-6 disabled:opacity-60">
      <Section icon={<MapPin />} tint="bg-primary-soft text-primary-ink" title="Where you deliver" subtitle="Only customers inside this distance can order.">
        <Field label="Delivery distance" required hint="0.5 to 30 km. A bigger area reaches more customers but takes longer to deliver." error={formState.errors.radiusKm?.message}>
          {(p) => (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <SuffixInput {...p} className="sm:w-36" suffix="km" type="number" inputMode="decimal" min={0.5} max={30} step={0.5} {...register('radiusKm')} />
              <Presets options={DISTANCES} value={v.radiusKm} onChange={(x) => set('radiusKm', x)} />
            </div>
          )}
        </Field>
      </Section>

      <Section icon={<IndianRupee />} tint="bg-success-soft text-success" title="What customers pay" subtitle="Paid in cash when the order arrives.">
        <Field label="Delivery fee" required error={formState.errors.fee?.message}>
          {(p) => (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <PrefixInput {...p} className="sm:w-36" prefix="₹" type="number" inputMode="decimal" min={0} {...register('fee')} />
              <Presets options={FEES} value={v.fee} onChange={(x) => set('fee', x)} />
            </div>
          )}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <Field label="Minimum order" optional hint="Smaller orders can't be placed." error={formState.errors.minOrderValue?.message}>
            {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('minOrderValue')} />}
          </Field>
          <Field label="Free delivery above" optional hint="Nudges customers to add more." error={formState.errors.freeDeliveryAbove?.message}>
            {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('freeDeliveryAbove')} />}
          </Field>
        </div>
      </Section>

      <Section icon={<Clock />} tint="bg-warning-soft text-warning" title="When you deliver" subtitle="Customers can only order inside these hours.">
        <Field label="Delivery hours" required error={formState.errors.close?.message ?? formState.errors.open?.message}>
          {(p) => (
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <Controller control={control} name="open" render={({ field }) => <TimeSelect {...p} aria-label="From" step={30} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />
              <span className="text-muted text-sm">to</span>
              <Controller control={control} name="close" render={({ field }) => <TimeSelect aria-label="Until" aria-invalid={p['aria-invalid']} step={30} endOfDay value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />
            </div>
          )}
        </Field>
        <div role="group" aria-labelledby="delivery-time-label" className="flex flex-col gap-2">
          <FieldLabel id="delivery-time-label" required>Time to deliver</FieldLabel>
          <Presets
            options={times.map(([a, b]) => ({ value: `${a}-${b}`, label: timeRange(a, b) }))}
            value={`${tMin}-${tMax}`}
            onChange={(x) => {
              const [a = '', b = ''] = x.split('-');
              set('timeMinMinutes', a);
              set('timeMaxMinutes', b);
            }}
          />
          {timeError ? <FieldError>{timeError}</FieldError> : <FieldHint>Shown to customers before they order. Promise what you can keep.</FieldHint>}
        </div>
      </Section>
    </fieldset>
  );

  const previewCard = (
    <aside aria-label="What customers see" className="lg:sticky lg:top-6">
      <Card className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-ink text-[17px] font-extrabold">What customers see</h2>
          <span className="text-muted text-xs">Updates as you edit</span>
        </div>
        <div className="border-line flex flex-col gap-2.5 rounded-[14px] border p-3.5">
          <Badge tone={v.enabled && addon.active ? 'success' : 'neutral'} className="self-start">
            <Bike className="size-3.5" aria-hidden /> Home delivery{!(v.enabled && addon.active) && ' · paused'}
          </Badge>
          <ul className="flex flex-col gap-2 text-sm">
            {preview.filter((l) => l.text).map((l) => (
              <li key={l.text} className="flex items-center gap-2.5 [&_svg]:size-4 [&_svg]:shrink-0">
                {l.icon}
                <span>{l.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-muted text-xs">This sits on your shop page next to the Order button.</p>
      </Card>
    </aside>
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Home delivery" subtitle="Sell to people who can't come to your shop. Cash on delivery." />
      <form noValidate onSubmit={submit} className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          {statusCard}
          {/* Without Delivery only the upsell shows; saved settings stay one tap away, read-only (UX P1-9). */}
          {addon.active ? (
            sections
          ) : settings.radiusM !== null ? (
            <details className="group">
              <summary className="text-primary-ink flex min-h-11 cursor-pointer items-center font-semibold">Your saved settings</summary>
              <div className="pt-2">{sections}</div>
            </details>
          ) : null}
        </div>
        {addon.active && previewCard}
        {addon.active && (
          <>
            <div className="lg:col-span-2">
              <FormError errors={formState.errors} />
            </div>
            <StickyActionBar className="items-center lg:col-span-2">
              <p className="text-muted flex-1 text-sm" aria-live="polite">{formState.isDirty ? 'You have unsaved changes' : 'No changes yet'}</p>
              <Button type="submit" size="lg" loading={formState.isSubmitting} disabled={!formState.isDirty}>
                <span className="lg:hidden">Save</span>
                <span className="hidden lg:inline">Save delivery settings</span>
              </Button>
            </StickyActionBar>
          </>
        )}
      </form>
    </div>
  );
}
