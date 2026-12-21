'use client';

import { type DeliverySettings, shopDeliverySchema, type ShopDeliveryInput } from '@adsapp/shared';
import { Badge, Button, Card, Field, PrefixInput, StickyActionBar, SuffixInput, Switch, TimeSelect } from '@adsapp/ui';
import { Bike } from 'lucide-react';
import Link from 'next/link';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { date } from '@/lib/format';

interface FormValues {
  enabled: boolean;
  radiusKm: string;
  fee: string;
  minOrderValue: string;
  freeDeliveryAbove: string;
  timeMinMinutes: string;
  timeMaxMinutes: string;
  ownHours: boolean;
  open: string;
  close: string;
}

/**
 * Delivery settings (§4): open only while the shop's package includes
 * Delivery (the API still calls it `addon`); without it they are kept but
 * paused. The server refuses saves without it (DELIVERY_ADDON_REQUIRED).
 */
export function DeliveryView({ settings, onSave }: { settings: DeliverySettings; onSave: (v: ShopDeliveryInput) => Promise<void> }) {
  const { addon } = settings;
  const rupee = (p: number | null) => (p == null ? '' : String(p / 100));
  const form = useForm<FormValues>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      enabled: settings.enabled,
      radiusKm: settings.radiusM ? String(settings.radiusM / 1000) : '5',
      fee: rupee(settings.fee ?? 0),
      minOrderValue: rupee(settings.minOrderValue),
      freeDeliveryAbove: rupee(settings.freeDeliveryAbove),
      timeMinMinutes: String(settings.timeMinMinutes ?? 30),
      timeMaxMinutes: String(settings.timeMaxMinutes ?? 45),
      ownHours: settings.hours !== null,
      open: settings.hours?.open ?? '10:00',
      close: settings.hours?.close ?? '20:00',
    },
  });
  const { register, handleSubmit, formState, control, setError } = form;
  const ownHours = useWatch({ control, name: 'ownHours' });
  const paise = (s: string) => (s.trim() === '' ? null : Math.round(Number(s) * 100));

  const submit = handleSubmit(async (v) => {
    const body: ShopDeliveryInput = {
      enabled: v.enabled,
      radiusM: Math.round(Number(v.radiusKm) * 1000),
      fee: paise(v.fee) ?? 0,
      minOrderValue: paise(v.minOrderValue),
      freeDeliveryAbove: paise(v.freeDeliveryAbove),
      timeMinMinutes: Number(v.timeMinMinutes),
      timeMaxMinutes: Number(v.timeMaxMinutes),
      hours: v.ownHours ? { open: v.open, close: v.close } : null,
    };
    const r = shopDeliverySchema.safeParse(body);
    if (!r.success) {
      const map: Record<string, keyof FormValues> = { radiusM: 'radiusKm', hours: 'close' };
      for (const i of r.error.issues) {
        const key = String(i.path[0]);
        const field = map[key] ?? (key in v ? (key as keyof FormValues) : 'root.server' as keyof FormValues);
        setError(field, { message: key === 'radiusM' ? 'From 0.5 to 30 km' : i.message });
      }
      return;
    }
    try {
      await onSave(body);
    } catch (e) {
      applyServerError(form, e);
    }
  });

  const formEl = (
    <form noValidate onSubmit={submit}>
      <fieldset disabled={!addon.active} className="flex flex-col gap-4 sm:gap-6 disabled:opacity-60">
        <Card className="flex flex-col gap-5 p-4 sm:p-6">
          <Controller control={control} name="enabled" render={({ field }) => <Switch label="Take delivery orders" description="Switch off to pause orders; settings are kept." checked={field.value} onChange={field.onChange} disabled={!addon.active} />} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Delivery distance" hint="From 0.5 to 30 km" error={formState.errors.radiusKm?.message}>
              {(p) => <SuffixInput {...p} suffix="km" type="number" inputMode="decimal" min={0.5} max={30} step={0.5} {...register('radiusKm')} />}
            </Field>
            <Field label="Delivery fee" error={formState.errors.fee?.message}>
              {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('fee')} />}
            </Field>
            <Field label="Minimum order" optional error={formState.errors.minOrderValue?.message}>
              {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('minOrderValue')} />}
            </Field>
            <Field label="Free delivery above" optional error={formState.errors.freeDeliveryAbove?.message}>
              {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('freeDeliveryAbove')} />}
            </Field>
            <Field label="Time to deliver — shortest" error={formState.errors.timeMinMinutes?.message}>
              {(p) => <SuffixInput {...p} suffix="min" type="number" inputMode="numeric" min={5} max={600} {...register('timeMinMinutes')} />}
            </Field>
            <Field label="Time to deliver — longest" error={formState.errors.timeMaxMinutes?.message}>
              {(p) => <SuffixInput {...p} suffix="min" type="number" inputMode="numeric" min={5} max={600} {...register('timeMaxMinutes')} />}
            </Field>
          </div>
          <Controller control={control} name="ownHours" render={({ field }) => <Switch label="Set delivery hours" description="Off = deliver whenever the shop is open." checked={field.value} onChange={field.onChange} disabled={!addon.active} />} />
          {ownHours && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="From">
                {(p) => <Controller control={control} name="open" render={({ field }) => <TimeSelect {...p} step={30} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />}
              </Field>
              <Field label="Until" error={formState.errors.close?.message}>
                {(p) => <Controller control={control} name="close" render={({ field }) => <TimeSelect {...p} step={30} endOfDay value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />}
              </Field>
            </div>
          )}
        </Card>
        <FormError errors={formState.errors} />
        {addon.active && (
          // Sits on the dashboard's phone nav (4rem + the home-indicator inset), not under it.
          <StickyActionBar className="bottom-[calc(4rem+env(safe-area-inset-bottom))] pb-3 lg:justify-end">
            <Button type="submit" size="lg" className="flex-1 lg:flex-none" loading={formState.isSubmitting}>
              Save delivery settings
            </Button>
          </StickyActionBar>
        )}
      </fieldset>
    </form>
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Home delivery" subtitle="Orders are home delivery only, cash on delivery." />
      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
            <Bike className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              Delivery {addon.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Not active</Badge>}
              {addon.active && <Badge tone={settings.live ? 'success' : 'warning'}>{settings.live ? 'Taking orders' : 'Paused'}</Badge>}
            </p>
            <p className="text-sm text-muted">
              {addon.active && addon.activeUntil ? `Paid until ${date(addon.activeUntil)}.` : addon.availableOnPlan ? 'Take home-delivery orders and list items with a package that includes Delivery.' : 'Home-delivery orders come with packages that include Delivery.'}
              {!addon.active && settings.radiusM !== null && ' Your saved settings come back when your package includes Delivery again.'}
            </p>
          </div>
        </div>
        {!addon.active && (
          <Link href="/shop/billing" className="inline-flex h-11 items-center justify-center rounded-control bg-primary px-4 font-semibold text-white hover:bg-primary-hover">
            See packages
          </Link>
        )}
      </Card>

      {/* Without Delivery only the upsell shows; saved settings stay one tap away, read-only (UX P1-9). */}
      {addon.active ? (
        formEl
      ) : settings.radiusM !== null ? (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary-ink">Your saved settings</summary>
          <div className="pt-2">{formEl}</div>
        </details>
      ) : null}
    </div>
  );
}
