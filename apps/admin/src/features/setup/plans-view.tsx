'use client';

import {
  type AdminPackage,
  type AdminPlan,
  type AdminPlanList,
  type AdminRole,
  type UpdatePackageInput,
  type UpdatePlanInput,
} from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, cn, Field, Input, OptionList, Sheet, Switch } from '@adsapp/ui';
import { Check, Hash, IndianRupee, Layers, Package, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { words } from '@/components/status';
import { applyServerError } from '@/lib/forms';
import { date, rupees } from '@/lib/format';

/**
 * Packages (A-09). A shop buys one package; every limit, flag and the price is
 * on the package. Plan levels only have a name. Only the super admin edits;
 * everyone else views. The server checks every value again. The platform's own
 * settings are under Settings in the menu (settings-view.tsx).
 */
export function PlansView({
  data,
  role,
  onSavePlan,
  onSavePackage,
}: {
  data: AdminPlanList;
  role: AdminRole;
  onSavePlan: (code: AdminPlan['code'], patch: UpdatePlanInput) => Promise<void>;
  onSavePackage: (code: string, patch: UpdatePackageInput) => Promise<void>;
}) {
  const editable = role === 'super_admin';
  const [editing, setEditing] = useState<AdminPackage | null>(null);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Packages"
        subtitle={
          editable
            ? 'Lowering a limit never deletes anything. A new price applies to new subscriptions; shops already paying keep theirs until they switch. A package with price ₹0 (other than Free) can’t be bought.'
            : 'Only the super admin can change these.'
        }
      />
      <LevelNames plans={data.plans} editable={editable} onSave={onSavePlan} />
      {data.plans.map((level) => {
        const packages = data.packages.filter((p) => p.planCode === level.code);
        if (packages.length === 0) return null;
        return (
          <section key={level.code} className="flex flex-col gap-3">
            <h2 className="text-[17px] font-extrabold">{level.name}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 [&>*]:min-w-0">
              {packages.map((p) => (
                <PackageCard key={p.id} pkg={p} onEdit={editable ? () => setEditing(p) : undefined} />
              ))}
            </div>
          </section>
        );
      })}
      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : ''}
        description="Lowering a limit never deletes anything. A new price applies to new subscriptions only."
        size="lg"
      >
        {editing && (
          <PackageEditor
            key={editing.id}
            pkg={editing}
            onSave={async (patch) => {
              await onSavePackage(editing.code, patch);
              setEditing(null);
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

function LevelNames({
  plans,
  editable,
  onSave,
}: {
  plans: AdminPlan[];
  editable: boolean;
  onSave: (code: AdminPlan['code'], patch: UpdatePlanInput) => Promise<void>;
}) {
  const form = useForm<Record<string, string>>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: Object.fromEntries(plans.map((p) => [p.code, p.name])),
  });
  return (
    <Card className="p-4 sm:p-5">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            for (const p of plans)
              if (v[p.code] !== undefined && v[p.code] !== p.name)
                await onSave(p.code, { name: v[p.code] });
            form.reset(v);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <CardHeader
          title="Plan levels"
          action={<span className="text-muted text-sm">Names only: they group the packages</span>}
        />
        <fieldset disabled={!editable} className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <Field key={p.code} label={words(p.code)} required>
              {(f) => <Input icon={<Layers />} {...f} maxLength={40} {...form.register(p.code)} />}
            </Field>
          ))}
        </fieldset>
        <FormError errors={form.formState.errors} />
        {editable && (
          <Button
            type="submit"
            variant="soft"
            className="self-start"
            loading={form.formState.isSubmitting}
            disabled={!form.formState.isDirty}
          >
            Save names
          </Button>
        )}
      </form>
    </Card>
  );
}

type NumberKey =
  | 'maxOffers'
  | 'maxCoupons'
  | 'maxBanners'
  | 'maxStaff'
  | 'maxShopVideos'
  | 'maxAppointmentQueues'
  | 'maxItems'
  | 'maxOrdersMonthly'
  | 'sortOrder';
type FlagKey = 'priorityRanking' | 'premiumBadge' | 'notifyFollowers' | 'allInsights' | 'isActive';

const NUMBERS: { key: NumberKey; label: string }[] = [
  { key: 'maxOffers', label: 'Live offers' },
  { key: 'maxCoupons', label: 'Coupons' },
  { key: 'maxBanners', label: 'Area banners' },
  { key: 'maxStaff', label: 'Staff logins' },
  { key: 'maxShopVideos', label: 'Shop videos' },
  { key: 'maxAppointmentQueues', label: 'Appointment queues (doctors, chairs)' },
  { key: 'maxItems', label: 'Store items (with photos)' },
  { key: 'maxOrdersMonthly', label: 'Orders / month' },
  { key: 'sortOrder', label: 'Order on screen' },
];
const FLAGS: { key: FlagKey; label: string }[] = [
  { key: 'priorityRanking', label: 'Priority ranking' },
  { key: 'premiumBadge', label: 'Premium label on posts' },
  { key: 'notifyFollowers', label: 'Notify followers' },
  { key: 'allInsights', label: 'All insights' },
  { key: 'isActive', label: 'On sale' },
];

/** What the server refuses anyway; greyed out here so it's clear. */
function lockedField(pkg: AdminPackage, key: NumberKey | 'price'): string | null {
  const free = pkg.code === 'free';
  if (
    free &&
    (key === 'price' || key === 'maxOffers' || key === 'maxCoupons' || key === 'maxBanners')
  )
    return 'Free stays ₹0 with no offers, coupons or banners';
  if (key === 'maxBanners' && pkg.planCode !== 'premium')
    return 'Banners are for Premium packages only';
  if (
    (key === 'maxItems' || key === 'maxOrdersMonthly') &&
    !pkg.includesDelivery
  )
    return 'Only for packages with Delivery';
  if (key === 'maxAppointmentQueues' && !pkg.includesAppointments)
    return 'Only for packages with Appointments';
  return null;
}

const includesText = (pkg: AdminPackage) =>
  [pkg.includesAppointments && 'Appointments', pkg.includesDelivery && 'Delivery'].filter(Boolean).join(' + ');

/** One package as shop owners see it on the billing page, with every limit and switch. */
function PackageCard({ pkg, onEdit }: { pkg: AdminPackage; onEdit?: () => void }) {
  const includes = includesText(pkg);
  const free = pkg.code === 'free';
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[17px] leading-6 font-bold break-words">{pkg.name}</h3>
          <p className="text-muted text-xs">{includes ? `Includes ${includes}` : words(pkg.planCode)}</p>
        </div>
        {!pkg.isActive ? (
          <Badge tone="neutral">Off sale</Badge>
        ) : !free && !pkg.buyable ? (
          <Badge tone="warning">No price</Badge>
        ) : (
          <Badge tone="success">On sale</Badge>
        )}
      </div>
      <div>
        <p>
          <span className="text-3xl font-semibold tabular-nums">{rupees(pkg.priceMonthly)}</span>
          <span className="text-muted"> / month{pkg.priceMonthly ? ' + GST' : ''}</span>
        </p>
        <p className="text-muted text-sm tabular-nums">{rupees(pkg.priceWithGst)} incl. GST</p>
      </div>
      <dl className="border-line flex flex-col gap-2 border-t pt-4 text-sm">
        {NUMBERS.map((n) => (
          <div key={n.key} className="flex items-baseline justify-between gap-3">
            <dt className="text-muted">{n.label}</dt>
            <dd className={cn('font-bold tabular-nums', lockedField(pkg, n.key) && 'text-muted font-medium')}>
              {lockedField(pkg, n.key) ? '—' : pkg[n.key].toLocaleString('en-IN')}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="flex flex-col gap-2 text-sm">
        {FLAGS.filter((f) => f.key !== 'isActive').map((f) => (
          <li key={f.key} className={cn('flex items-center gap-2', !pkg[f.key] && 'text-muted')}>
            {pkg[f.key] ? <Check className="text-success size-4 shrink-0" aria-hidden /> : <X className="size-4 shrink-0" aria-hidden />}
            <span>
              {f.label}
              {!pkg[f.key] && <span className="sr-only">: no</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3 pt-1">
        {onEdit && (
          <Button variant="outline" block leftIcon={<Pencil className="size-4" />} onClick={onEdit} aria-label={`Edit ${pkg.name}`}>
            Edit
          </Button>
        )}
        <p className="text-muted text-xs break-words">
          <code className="break-all">{pkg.code}</code> · updated {date(pkg.updatedAt)}
          {pkg.razorpayPlanId ? ` · Razorpay ${pkg.razorpayPlanId}` : ''}
        </p>
      </div>
    </Card>
  );
}

function PackageEditor({ pkg, onSave }: { pkg: AdminPackage; onSave: (p: UpdatePackageInput) => Promise<void> }) {
  const defaults = {
    name: pkg.name,
    price: String(pkg.priceMonthly / 100),
    ...Object.fromEntries(NUMBERS.map((n) => [n.key, String(pkg[n.key])])),
    ...Object.fromEntries(FLAGS.map((f) => [f.key, pkg[f.key]])),
  } as Record<string, string | boolean>;
  const form = useForm<Record<string, string | boolean>>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: defaults,
  });
  return (
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={form.handleSubmit(async (v) => {
          const patch: Record<string, unknown> = {};
          if (v.name !== undefined && v.name !== pkg.name) patch.name = String(v.name);
          if (v.price !== undefined && !lockedField(pkg, 'price')) {
            const price = Math.round(Number(v.price) * 100);
            if (price !== pkg.priceMonthly) patch.priceMonthly = price;
          }
          for (const n of NUMBERS)
            if (
              v[n.key] !== undefined &&
              !lockedField(pkg, n.key) &&
              Number(v[n.key]) !== pkg[n.key]
            )
              patch[n.key] = Number(v[n.key]);
          for (const f of FLAGS)
            if (v[f.key] !== undefined && v[f.key] !== pkg[f.key]) patch[f.key] = v[f.key];
          if (Object.keys(patch).length === 0) return;
          try {
            await onSave(patch as UpdatePackageInput);
            form.reset(v);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 [&>*]:min-w-0">
            <Field
              label="Name"
              required
              error={form.formState.errors.name?.message as string | undefined}
            >
              {(p) => <Input icon={<Package />} {...p} maxLength={60} {...form.register('name')} />}
            </Field>
            <Field
              label="Price / month (₹, excl. GST)"
              required
              hint={lockedField(pkg, 'price') ?? undefined}
              error={form.formState.errors.priceMonthly?.message as string | undefined}
            >
              {(p) => (
                <Input
                  icon={<IndianRupee />}
                  {...p}
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={!!lockedField(pkg, 'price')}
                  {...form.register('price')}
                />
              )}
            </Field>
            {NUMBERS.map((n) => {
              const locked = lockedField(pkg, n.key);
              return (
                <Field
                  key={n.key}
                  label={n.label}
                  required
                  hint={locked ?? undefined}
                  error={form.formState.errors[n.key]?.message as string | undefined}
                >
                  {(p) => (
                    <Input
                      icon={<Hash />}
                      {...p}
                      type="number"
                      min={0}
                      disabled={!!locked}
                      {...form.register(n.key)}
                    />
                  )}
                </Field>
              );
            })}
          </div>
          <OptionList>
            {FLAGS.map((f) => (
              <Controller
                key={f.key}
                control={form.control}
                name={f.key}
                render={({ field }) => (
                  <Switch
                    label={f.label}
                    disabled={pkg.code === 'free' && f.key === 'isActive'}
                    checked={!!field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            ))}
          </OptionList>
        </div>
        <FormError errors={form.formState.errors} />
        <Button type="submit" size="lg" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>
          Save {pkg.name}
        </Button>
      </form>
  );
}
