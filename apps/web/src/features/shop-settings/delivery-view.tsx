'use client';

import { type DeliverySettings, shopDeliverySchema, type ShopDeliveryInput } from '@adsapp/shared';
import { Badge, Button, Card, Field, Input, Notice, PrefixInput, Switch } from '@adsapp/ui';
import { Bike } from 'lucide-react';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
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
  const form = useForm<FormValues>({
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
  const { register, handleSubmit, formState, control, watch, setError } = form;
  const ownHours = watch('ownHours');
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

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Home delivery" subtitle="Orders are home delivery only, cash on delivery." />
      <Card className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
          <Bike className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold">
            Delivery {addon.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Not active</Badge>}
          </p>
          <p className="text-sm text-muted">
            {addon.active && addon.activeUntil ? `Paid until ${date(addon.activeUntil)}.` : addon.availableOnPlan ? 'Take home-delivery orders and list items with a package that includes Delivery.' : 'Home-delivery orders come with packages that include Delivery.'}
          </p>
        </div>
        {!addon.active && (
          <Link href="/shop/billing" className="inline-flex h-11 items-center rounded-control bg-primary px-4 font-semibold text-white hover:bg-primary-hover">
            See packages
          </Link>
        )}
        {addon.active && <Badge tone={settings.live ? 'success' : 'warning'}>{settings.live ? 'Taking orders' : 'Paused'}</Badge>}
      </Card>

      {!addon.active && settings.radiusM !== null && <Notice tone="info">Your delivery settings are kept and come back when your package includes Delivery again.</Notice>}

      <form noValidate onSubmit={submit}>
        <fieldset disabled={!addon.active} className="flex flex-col gap-4 sm:gap-6 disabled:opacity-60">
          <Card className="flex flex-col gap-5 p-4 sm:p-6">
            <Controller control={control} name="enabled" render={({ field }) => <Switch label="Take delivery orders" description="Switch off to pause orders; settings are kept." checked={field.value} onChange={field.onChange} disabled={!addon.active} />} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Delivery distance (km)" hint="Up to 30 km" error={formState.errors.radiusKm?.message}>
                {(p) => <Input {...p} type="number" inputMode="decimal" min={0.5} max={30} step={0.5} {...register('radiusKm')} />}
              </Field>
              <Field label="Delivery fee" error={formState.errors.fee?.message}>
                {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('fee')} />}
              </Field>
              <Field label="Minimum order (optional)" error={formState.errors.minOrderValue?.message}>
                {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('minOrderValue')} />}
              </Field>
              <Field label="Free delivery above (optional)" error={formState.errors.freeDeliveryAbove?.message}>
                {(p) => <PrefixInput {...p} prefix="₹" type="number" inputMode="decimal" min={0} {...register('freeDeliveryAbove')} />}
              </Field>
              <Field label="Time to deliver — shortest (min)" error={formState.errors.timeMinMinutes?.message}>
                {(p) => <Input {...p} type="number" inputMode="numeric" min={5} max={600} {...register('timeMinMinutes')} />}
              </Field>
              <Field label="Time to deliver — longest (min)" error={formState.errors.timeMaxMinutes?.message}>
                {(p) => <Input {...p} type="number" inputMode="numeric" min={5} max={600} {...register('timeMaxMinutes')} />}
              </Field>
            </div>
            <Controller control={control} name="ownHours" render={({ field }) => <Switch label="Set delivery hours" description="Off = deliver whenever the shop is open." checked={field.value} onChange={field.onChange} disabled={!addon.active} />} />
            {ownHours && (
              <div className="grid grid-cols-2 gap-4">
                <Field label="From">{(p) => <Input {...p} type="time" {...register('open')} />}</Field>
                <Field label="Until" error={formState.errors.close?.message}>
                  {(p) => <Input {...p} type="time" {...register('close')} />}
                </Field>
              </div>
            )}
          </Card>
          <FormError errors={formState.errors} />
          <Button type="submit" size="lg" className="self-end" loading={formState.isSubmitting}>
            Save delivery settings
          </Button>
        </fieldset>
      </form>
    </div>
  );
}
