'use client';

import {
  type AdminPackage,
  type AdminPlan,
  type AdminPlanList,
  type AdminRole,
  type PlatformSettings,
  type UpdatePackageInput,
  type UpdatePlanInput,
} from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, Checkbox, Field, Input } from '@adsapp/ui';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { date, rupees } from '@/lib/format';
import { Hash, IndianRupee, Layers, Package } from 'lucide-react';

/**
 * Packages and settings (A-09). A shop buys one package; every limit, flag and
 * the price is on the package. Plan levels only have a name. Only the super
 * admin edits; everyone else views. The server checks every value again.
 */
export function PlansView({
  data,
  role,
  onSavePlan,
  onSavePackage,
  onSaveSettings,
}: {
  data: AdminPlanList;
  role: AdminRole;
  onSavePlan: (code: AdminPlan['code'], patch: UpdatePlanInput) => Promise<void>;
  onSavePackage: (code: string, patch: UpdatePackageInput) => Promise<void>;
  onSaveSettings: (s: Partial<PlatformSettings>) => Promise<void>;
}) {
  const editable = role === 'super_admin';
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Packages & settings"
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
            <h2 className="text-lg font-semibold">{level.name}</h2>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3 [&>*]:min-w-0">
              {packages.map((p) => (
                <PackageEditor
                  key={p.id}
                  pkg={p}
                  editable={editable}
                  onSave={(patch) => onSavePackage(p.code, patch)}
                />
              ))}
            </div>
          </section>
        );
      })}
      <SettingsEditor settings={data.settings} editable={editable} onSave={onSaveSettings} />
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
    <Card className="p-5">
      <form
        noValidate
        className="flex flex-col gap-3"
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
        <fieldset disabled={!editable} className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <Field key={p.code} label={p.code} required>
              {(f) => <Input icon={<Layers />} {...f} maxLength={40} {...form.register(p.code)} />}
            </Field>
          ))}
        </fieldset>
        <FormError errors={form.formState.errors} />
        {editable && (
          <Button
            type="submit"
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
  | 'whatsappCreditsMonthly'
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
  { key: 'whatsappCreditsMonthly', label: 'WhatsApp alerts / month' },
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
    (key === 'whatsappCreditsMonthly' || key === 'maxItems' || key === 'maxOrdersMonthly') &&
    !pkg.includesDelivery
  )
    return 'Only for packages with Delivery';
  if (key === 'maxAppointmentQueues' && !pkg.includesAppointments)
    return 'Only for packages with Appointments';
  return null;
}

function PackageEditor({
  pkg,
  editable,
  onSave,
}: {
  pkg: AdminPackage;
  editable: boolean;
  onSave: (p: UpdatePackageInput) => Promise<void>;
}) {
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
  const includes = [pkg.includesAppointments && 'Appointments', pkg.includesDelivery && 'Delivery']
    .filter(Boolean)
    .join(' + ');
  return (
    <Card className="p-5">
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
        <CardHeader
          title={pkg.name}
          action={
            <span className="flex items-center gap-2">
              {!pkg.isActive && <Badge tone="neutral">Off sale</Badge>}
              {pkg.code !== 'free' && !pkg.buyable && pkg.isActive && (
                <Badge tone="warning">No price</Badge>
              )}
              <span className="text-muted text-sm">{rupees(pkg.priceWithGst)} incl. GST</span>
            </span>
          }
        />
        <p className="text-muted -mt-2 text-xs">
          <code className="break-all">{pkg.code}</code>
          {includes ? ` · includes ${includes}` : ''}
        </p>
        <fieldset disabled={!editable} className="flex min-w-0 flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 [&>*]:min-w-0">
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
                  disabled={!editable || !!lockedField(pkg, 'price')}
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
                      disabled={!editable || !!locked}
                      {...form.register(n.key)}
                    />
                  )}
                </Field>
              );
            })}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2">
            {FLAGS.map((f) => (
              <Checkbox
                key={f.key}
                label={f.label}
                disabled={!editable || (pkg.code === 'free' && f.key === 'isActive')}
                {...form.register(f.key)}
              />
            ))}
          </div>
        </fieldset>
        <FormError errors={form.formState.errors} />
        {editable && (
          <Button
            type="submit"
            loading={form.formState.isSubmitting}
            disabled={!form.formState.isDirty}
          >
            Save {pkg.name}
          </Button>
        )}
        <p className="text-muted text-xs">
          Updated {date(pkg.updatedAt)}
          {pkg.razorpayPlanId ? ` · Razorpay ${pkg.razorpayPlanId}` : ''}
        </p>
      </form>
    </Card>
  );
}

// ─── Platform settings ─────────────────────────────────────────────

type SettingKey = keyof PlatformSettings;
interface SettingField {
  key: SettingKey;
  label: string;
  /** `rupees`: stored in paise, typed in ₹. */
  kind: 'number' | 'rupees' | 'switch';
  step?: number;
}

const SETTING_GROUPS: { title: string; fields: SettingField[] }[] = [
  {
    title: 'Billing and shops',
    fields: [
      { key: 'graceDays', label: 'Grace days after a failed renewal', kind: 'number' },
      { key: 'followerNotifyDailyCap', label: 'Follower alerts per shop per day', kind: 'number' },
      { key: 'maxItemsPerShop', label: 'Store items per shop (at most 10,000)', kind: 'number' },
      { key: 'bannerReachKm', label: 'Area banner reach (km)', kind: 'number', step: 0.5 },
      { key: 'placeMinShops', label: 'Live shops before a place is listed', kind: 'number' },
      {
        key: 'offerMaxDays',
        label: 'Longest an offer post can run (days, at most 366)',
        kind: 'number',
      },
      {
        key: 'offerPurgeDays',
        label: 'Days after a post ends before its photos are deleted (Insights keeps the numbers)',
        kind: 'number',
      },
    ],
  },
  {
    title: 'Feed ranking',
    fields: [
      {
        key: 'feedDistanceKm',
        label: 'Score halves at this distance (km)',
        kind: 'number',
        step: 0.5,
      },
      { key: 'feedFreshnessDays', label: 'Score halves after (days)', kind: 'number', step: 0.5 },
      { key: 'feedPremiumBoost', label: 'Priority ranking boost (×)', kind: 'number', step: 0.1 },
    ],
  },
  {
    title: 'Paid events',
    fields: [
      {
        key: 'eventPrice',
        label: 'Price per event (₹, excl. GST; 0 = not on sale)',
        kind: 'rupees',
      },
      { key: 'eventMaxDays', label: 'Longest an event post can show (days)', kind: 'number' },
    ],
  },
  {
    title: 'Extra appointment queues',
    fields: [
      {
        key: 'queuePackPriceMonthly',
        label: 'Price of each +5 queues a month (₹, excl. GST; 0 = not on sale)',
        kind: 'rupees',
      },
    ],
  },
  {
    title: 'Creator programme',
    fields: [
      { key: 'creatorsEnabled', label: 'Stage 1: applications and creator reels', kind: 'switch' },
      { key: 'creatorCodesEnabled', label: 'Stage 2: sign-up codes and coins', kind: 'switch' },
      { key: 'reelRequestsEnabled', label: 'Stage 3: reel requests from shops', kind: 'switch' },
      { key: 'creatorMinSubscribers', label: 'Minimum subscribers', kind: 'number' },
      { key: 'creatorReapplyDays', label: 'Days before re-applying', kind: 'number' },
      {
        key: 'screenshotRetentionDays',
        label: 'Keep screenshots (days after decision)',
        kind: 'number',
      },
      {
        key: 'shopReferralCommissionPercent',
        label: "Creator's share of a referred shop's first payment (%, excl. GST; 0 = none)",
        kind: 'number',
        step: 0.01,
      },
      { key: 'coinsPerSignup', label: 'Coins per code sign-up', kind: 'number' },
      { key: 'coinValuePaise', label: 'One coin is worth (paise)', kind: 'number' },
      { key: 'codeSignupWindowDays', label: 'Days after sign-up to enter a code', kind: 'number' },
      {
        key: 'pointsWindowDays',
        label: 'Points count sign-ups of the last (days)',
        kind: 'number',
      },
      { key: 'reelDistanceKm', label: 'Reel score halves at (km)', kind: 'number', step: 0.5 },
      {
        key: 'reelFreshnessDays',
        label: 'Reel score halves after (days)',
        kind: 'number',
        step: 0.5,
      },
      { key: 'reelsPerCreatorPerPage', label: 'Reels of one creator per page', kind: 'number' },
      { key: 'reelRequestMaxOpen', label: 'Open reel requests per shop', kind: 'number' },
      { key: 'reelRequestMaxDays', label: 'A reel request ends within (days)', kind: 'number' },
    ],
  },
];

const FIELDS = SETTING_GROUPS.flatMap((g) => g.fields);

function toForm(f: SettingField, value: PlatformSettings[SettingKey]): string | boolean {
  if (f.kind === 'switch') return Boolean(value);
  return String(f.kind === 'rupees' ? Number(value) / 100 : value);
}
function fromForm(f: SettingField, value: string | boolean): number | boolean {
  if (f.kind === 'switch') return Boolean(value);
  return f.kind === 'rupees' ? Math.round(Number(value) * 100) : Number(value);
}

function SettingsEditor({
  settings,
  editable,
  onSave,
}: {
  settings: PlatformSettings;
  editable: boolean;
  onSave: (s: Partial<PlatformSettings>) => Promise<void>;
}) {
  const form = useForm<Record<string, string | boolean>>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: Object.fromEntries(FIELDS.map((f) => [f.key, toForm(f, settings[f.key])])),
  });
  return (
    <Card className="p-5">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={form.handleSubmit(async (v) => {
          const patch: Record<string, unknown> = {};
          for (const f of FIELDS) {
            if (v[f.key] === undefined) continue;
            const next = fromForm(f, v[f.key]!);
            if (next !== settings[f.key]) patch[f.key] = next;
          }
          if (Object.keys(patch).length === 0) return;
          try {
            await onSave(patch as Partial<PlatformSettings>);
            form.reset(v);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <CardHeader title="Platform settings" />
        <fieldset disabled={!editable} className="flex min-w-0 flex-col gap-5">
          {SETTING_GROUPS.map((g) => (
            <div key={g.title} className="flex flex-col gap-3">
              <h3 className="text-muted text-sm font-semibold">{g.title}</h3>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {g.fields.map((f) =>
                  f.kind === 'switch' ? (
                    <Checkbox key={f.key} label={f.label} {...form.register(f.key)} />
                  ) : (
                    <Field
                      key={f.key}
                      label={f.label}
                      required
                      error={form.formState.errors[f.key]?.message as string | undefined}
                    >
                      {(p) => (
                        <Input
                          icon={f.kind === 'rupees' ? <IndianRupee /> : <Hash />}
                          {...p}
                          type="number"
                          min={0}
                          step={f.step ?? (f.kind === 'rupees' ? 0.01 : 1)}
                          {...form.register(f.key)}
                        />
                      )}
                    </Field>
                  ),
                )}
              </div>
            </div>
          ))}
        </fieldset>
        <FormError errors={form.formState.errors} />
        {editable && (
          <Button
            type="submit"
            className="self-start"
            loading={form.formState.isSubmitting}
            disabled={!form.formState.isDirty}
          >
            Save settings
          </Button>
        )}
      </form>
    </Card>
  );
}
