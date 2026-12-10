'use client';

import { errorMessage } from '@adsapp/api';
import {
  type ActivityLogEntry,
  type AdminAccount,
  type AdminAccountList,
  type AdminArea,
  type AdminCategory,
  type AdminCity,
  type AdminPlan,
  type AdminPlanList,
  type AdminRole,
  type AreaInput,
  areaInputSchema,
  inviteAdminSchema,
  type InviteAdminInput,
  type PlatformSettings,
  type UpdatePlanInput,
} from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, Checkbox, Field, Input, Notice, Select, Sheet, Tabs } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ROLE_LABEL } from '@/components/admin-shell';
import { type Column, DataTable, FilterBar } from '@/components/data-table';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { applyServerError } from '@/lib/forms';
import { date, dateTime, rupees } from '@/lib/format';

// ─── Plans and settings (A-09) ─────────────────────────────────────

const LIMITS: { key: keyof AdminPlan & keyof UpdatePlanInput; label: string }[] = [
  { key: 'maxOffers', label: 'Live offers' },
  { key: 'maxCoupons', label: 'Coupons' },
  { key: 'maxBanners', label: 'Banners' },
  { key: 'maxStaff', label: 'Staff logins' },
];
const FLAGS: { key: keyof AdminPlan & keyof UpdatePlanInput; label: string }[] = [
  { key: 'deliveryAddonAllowed', label: 'Can buy Delivery add-on' },
  { key: 'priorityRanking', label: 'Priority ranking' },
  { key: 'notifyFollowers', label: 'Notify followers' },
  { key: 'allInsights', label: 'All insights' },
  { key: 'isActive', label: 'On sale' },
];

/** Only the super admin edits; everyone else views (A-09). Every change is logged. */
export function PlansView({ data, role, onSavePlan, onSaveSettings }: { data: AdminPlanList; role: AdminRole; onSavePlan: (code: AdminPlan['code'], patch: UpdatePlanInput) => Promise<void>; onSaveSettings: (s: Partial<PlatformSettings>) => Promise<void> }) {
  const editable = role === 'super_admin';
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Plans & settings" subtitle={editable ? 'Lowering a limit never deletes anything; a new price applies to new subscriptions and renewals.' : 'Only the super admin can change these.'} />
      <div className="grid gap-4 xl:grid-cols-3">
        {data.plans.map((p) => <PlanEditor key={p.id} plan={p} editable={editable} onSave={(patch) => onSavePlan(p.code, patch)} />)}
      </div>
      <SettingsEditor settings={data.settings} editable={editable} onSave={onSaveSettings} />
    </div>
  );
}

function PlanEditor({ plan, editable, onSave }: { plan: AdminPlan; editable: boolean; onSave: (p: UpdatePlanInput) => Promise<void> }) {
  const form = useForm<Record<string, string | boolean>>({
    defaultValues: { name: plan.name, price: String(plan.priceMonthly / 100), ...Object.fromEntries(LIMITS.map((l) => [l.key, String(plan[l.key])])), ...Object.fromEntries(FLAGS.map((f) => [f.key, plan[f.key] as boolean])) },
  });
  const isFree = plan.code === 'free';
  return (
    <Card className="p-5">
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={form.handleSubmit(async (v) => {
          const patch: UpdatePlanInput = {};
          if (v.name !== plan.name) patch.name = String(v.name);
          const price = Math.round(Number(v.price) * 100);
          if (!isFree && price !== plan.priceMonthly) patch.priceMonthly = price;
          for (const l of LIMITS) if (Number(v[l.key]) !== plan[l.key]) (patch as Record<string, unknown>)[l.key] = Number(v[l.key]);
          for (const f of FLAGS) if (v[f.key] !== plan[f.key]) (patch as Record<string, unknown>)[f.key] = v[f.key];
          if (Object.keys(patch).length === 0) return;
          try {
            await onSave(patch);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <CardHeader title={plan.name} action={<span className="text-sm text-muted">{rupees(plan.priceWithGst)} incl. GST</span>} />
        <fieldset disabled={!editable} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name">{(p) => <Input {...p} {...form.register('name')} />}</Field>
            <Field label="Price / month (₹, excl. GST)" hint={isFree ? 'Free stays ₹0' : undefined}>{(p) => <Input {...p} type="number" min={0} disabled={isFree || !editable} {...form.register('price')} />}</Field>
            {LIMITS.map((l) => (
              <Field key={l.key} label={l.label}>{(p) => <Input {...p} type="number" min={0} disabled={(isFree && l.key !== 'maxStaff') || !editable} {...form.register(l.key)} />}</Field>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2">
            {FLAGS.map((f) => <Checkbox key={f.key} label={f.label} {...form.register(f.key)} />)}
          </div>
        </fieldset>
        <FormError errors={form.formState.errors} />
        {editable && <Button type="submit" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>Save {plan.name}</Button>}
        <p className="text-xs text-muted">Updated {date(plan.updatedAt)}{plan.razorpayPlanId ? ` · Razorpay ${plan.razorpayPlanId}` : ''}</p>
      </form>
    </Card>
  );
}

function SettingsEditor({ settings, editable, onSave }: { settings: PlatformSettings; editable: boolean; onSave: (s: Partial<PlatformSettings>) => Promise<void> }) {
  const form = useForm({ defaultValues: { graceDays: String(settings.graceDays), followerNotifyDailyCap: String(settings.followerNotifyDailyCap) } });
  return (
    <Card className="p-5">
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await onSave({ graceDays: Number(v.graceDays), followerNotifyDailyCap: Number(v.followerNotifyDailyCap) });
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <CardHeader title="Platform settings" />
        <fieldset disabled={!editable} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Grace days after failed renewal" error={form.formState.errors.graceDays?.message}>{(p) => <Input {...p} type="number" min={0} max={30} {...form.register('graceDays')} />}</Field>
          <Field label="Follower alerts per shop per day" error={form.formState.errors.followerNotifyDailyCap?.message}>{(p) => <Input {...p} type="number" min={1} max={50} {...form.register('followerNotifyDailyCap')} />}</Field>
        </fieldset>
        <FormError errors={form.formState.errors} />
        {editable && <Button type="submit" className="self-start" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>Save settings</Button>}
      </form>
    </Card>
  );
}

// ─── Cities, areas, categories (A-10) ──────────────────────────────

export function PlacesView({ cities, areas, categories, role, onSaveArea, onToggleArea, onToggleCategory }: { cities: AdminCity[]; areas: AdminArea[]; categories: AdminCategory[]; role: AdminRole; onSaveArea: (v: AreaInput, id: string | null) => Promise<void>; onToggleArea: (a: AdminArea) => Promise<void>; onToggleCategory: (c: AdminCategory) => Promise<void> }) {
  const [tab, setTab] = useState<'areas' | 'categories' | 'cities'>('areas');
  const [editing, setEditing] = useState<AdminArea | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const editable = role !== 'support';
  const run = (p: Promise<void>) => p.catch((e: unknown) => setError(errorMessage(e)));
  const areaCols: Column<AdminArea>[] = [
    { key: 'n', header: 'Area', cell: (a) => <div className="flex flex-col"><span className="font-semibold">{a.name}</span><span className="text-xs text-muted">{a.cityName} · {a.slug}</span></div> },
    { key: 'c', header: 'Centre', cell: (a) => (a.lat != null ? <a className="text-primary-ink hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lng}`}>{a.lat.toFixed(4)}, {a.lng!.toFixed(4)}</a> : '—') },
    { key: 'r', header: 'Radius', align: 'right', cell: (a) => `${(a.radiusM / 1000).toFixed(1)} km` },
    { key: 's', header: 'Shops', align: 'right', cell: (a) => a.shopCount },
    { key: 'st', header: 'Status', cell: (a) => <Badge tone={a.isActive ? 'success' : 'neutral'}>{a.isActive ? 'Active' : 'Off'}</Badge> },
    { key: 'x', header: '', cell: (a) => (editable ? <div className="flex justify-end gap-1"><Button size="sm" variant="ghost" onClick={() => setEditing(a)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => void run(onToggleArea(a))}>{a.isActive ? 'Switch off' : 'Switch on'}</Button></div> : null) },
  ];
  const catCols: Column<AdminCategory>[] = [
    { key: 'o', header: 'Order', align: 'right', cell: (c) => c.sortOrder },
    { key: 'n', header: 'Category', cell: (c) => <div className="flex flex-col"><span className="font-semibold">{c.name}</span><span className="text-xs text-muted">{c.slug} · icon {c.icon ?? '—'}</span></div> },
    { key: 's', header: 'Shops', align: 'right', cell: (c) => c.shopCount },
    { key: 'st', header: 'Status', cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Off'}</Badge> },
    { key: 'x', header: '', cell: (c) => (editable ? <Button size="sm" variant="ghost" onClick={() => void run(onToggleCategory(c))}>{c.isActive ? 'Switch off' : 'Switch on'}</Button> : null) },
  ];
  const cityCols: Column<AdminCity>[] = [
    { key: 'n', header: 'City', cell: (c) => <span className="font-semibold">{c.name}</span> },
    { key: 's', header: 'State', cell: (c) => c.state },
    { key: 'a', header: 'Areas', align: 'right', cell: (c) => c.areaCount },
    { key: 'st', header: 'Status', cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Off'}</Badge> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Areas & categories" subtitle="A shop's area is set from its map pin: the active area whose circle holds it." actions={editable && tab === 'areas' && <Button onClick={() => setEditing('new')}>Add area</Button>} />
      {error && <Notice tone="danger">{error}</Notice>}
      <Card className="px-4 pt-1">
        <Tabs label="Places" className="border-none" value={tab} onChange={setTab} items={[{ value: 'areas', label: 'Areas', count: areas.length }, { value: 'categories', label: 'Categories', count: categories.length }, { value: 'cities', label: 'Cities', count: cities.length }]} />
      </Card>
      {tab === 'areas' && <DataTable columns={areaCols} rows={areas} rowKey={(a) => a.id} caption="Areas" />}
      {tab === 'categories' && <DataTable columns={catCols} rows={categories} rowKey={(c) => c.id} caption="Categories" />}
      {tab === 'cities' && <DataTable columns={cityCols} rows={cities} rowKey={(c) => c.id} caption="Cities" />}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add an area' : 'Edit area'}>
        {editing && <AreaForm area={editing === 'new' ? null : editing} cities={cities} onSubmit={async (v) => { await onSaveArea(v, editing === 'new' ? null : editing.id); setEditing(null); }} />}
      </Sheet>
    </div>
  );
}

function AreaForm({ area, cities, onSubmit }: { area: AdminArea | null; cities: AdminCity[]; onSubmit: (v: AreaInput) => Promise<void> }) {
  const form = useForm<AreaInput>({
    resolver: standardSchemaResolver(areaInputSchema),
    defaultValues: { cityId: area?.cityId ?? cities[0]?.id ?? '', name: area?.name ?? '', lat: area?.lat ?? (undefined as unknown as number), lng: area?.lng ?? (undefined as unknown as number), radiusM: area?.radiusM ?? 5000, isActive: area?.isActive ?? true },
  });
  const { register, formState } = form;
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={form.handleSubmit(async (v) => { try { await onSubmit(v); } catch (e) { applyServerError(form, e); } })}>
      <Field label="City" error={formState.errors.cityId?.message}>{(p) => <Select {...p} {...register('cityId')}>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
      <Field label="Area name" error={formState.errors.name?.message}>{(p) => <Input {...p} {...register('name')} />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Centre latitude" error={formState.errors.lat?.message}>{(p) => <Input {...p} type="number" step="any" {...register('lat', { valueAsNumber: true })} />}</Field>
        <Field label="Centre longitude" error={formState.errors.lng?.message}>{(p) => <Input {...p} type="number" step="any" {...register('lng', { valueAsNumber: true })} />}</Field>
      </div>
      <Field label="Radius (metres, 500–30,000)" error={formState.errors.radiusM?.message}>{(p) => <Input {...p} type="number" min={500} max={30000} step={100} {...register('radiusM', { valueAsNumber: true })} />}</Field>
      <Checkbox label="Active" {...register('isActive')} />
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>Save area</Button>
    </form>
  );
}

// ─── Admin accounts (A-02) ─────────────────────────────────────────

/** Each role manages only the roles below it; the API sends `assignableRoles` and refuses the rest. */
export function AccountsView({ data, onInvite, onDisable, onEnable, onResend }: { data: AdminAccountList; onInvite: (v: InviteAdminInput) => Promise<void>; onDisable: (a: AdminAccount, reason: string) => Promise<void>; onEnable: (a: AdminAccount) => Promise<void>; onResend: (a: AdminAccount) => Promise<void> }) {
  const [inviting, setInviting] = useState(false);
  const [disabling, setDisabling] = useState<AdminAccount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = (p: Promise<void>) => p.catch((e: unknown) => setError(errorMessage(e)));
  const form = useForm<InviteAdminInput>({ resolver: standardSchemaResolver(inviteAdminSchema), defaultValues: { email: '', name: '', role: data.assignableRoles.at(-1) ?? 'support' } });
  const cols: Column<AdminAccount>[] = [
    { key: 'n', header: 'Name', cell: (a) => <div className="flex flex-col"><span className="font-semibold">{a.name ?? '—'}</span><span className="text-xs text-muted">{a.email}</span></div> },
    { key: 'r', header: 'Role', cell: (a) => ROLE_LABEL[a.role] },
    { key: 's', header: 'Status', cell: (a) => <Badge tone={a.status === 'active' ? 'success' : a.status === 'invited' ? 'warning' : 'neutral'}>{a.status}</Badge> },
    { key: 'l', header: 'Last login', cell: (a) => (a.lastLoginAt ? dateTime(a.lastLoginAt) : '—') },
    { key: 'b', header: 'Invited by', cell: (a) => a.createdBy?.name ?? 'Server script' },
    {
      key: 'x',
      header: '',
      cell: (a) => (
        <div className="flex justify-end gap-1">
          {a.status !== 'disabled' && <Button size="sm" variant="ghost" onClick={() => void run(onResend(a))}>{a.status === 'invited' ? 'Resend link' : 'Reset password'}</Button>}
          {a.status === 'disabled' ? <Button size="sm" variant="ghost" onClick={() => void run(onEnable(a))}>Enable</Button> : <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDisabling(a)}>Disable</Button>}
        </div>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Admin accounts" subtitle="You can manage only the roles below yours." actions={data.assignableRoles.length > 0 && <Button onClick={() => setInviting(true)}>Invite</Button>} />
      {error && <Notice tone="danger">{error}</Notice>}
      <DataTable columns={cols} rows={data.accounts} rowKey={(a) => a.id} empty="No accounts you can manage." caption="Admin accounts" />
      <Sheet open={inviting} onClose={() => setInviting(false)} title="Invite an admin" description="They get a one-time link (48 hours) to set their own password." size="sm">
        <form noValidate className="flex flex-col gap-4" onSubmit={form.handleSubmit(async (v) => { try { await onInvite(v); form.reset(); setInviting(false); } catch (e) { applyServerError(form, e); } })}>
          <Field label="Name" error={form.formState.errors.name?.message}>{(p) => <Input {...p} {...form.register('name')} />}</Field>
          <Field label="Work email" error={form.formState.errors.email?.message}>{(p) => <Input {...p} type="email" {...form.register('email')} />}</Field>
          <Field label="Role" error={form.formState.errors.role?.message}>{(p) => <Select {...p} {...form.register('role')}>{data.assignableRoles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select>}</Field>
          <FormError errors={form.formState.errors} />
          <Button type="submit" size="lg" loading={form.formState.isSubmitting}>Send invite</Button>
        </form>
      </Sheet>
      <ReasonDialog open={disabling !== null} onClose={() => setDisabling(null)} title={`Disable ${disabling?.name ?? disabling?.email}?`} body="They are logged out at once and can't log in until enabled." confirmLabel="Disable" required={false} onConfirm={(r) => onDisable(disabling!, r)} />
    </div>
  );
}

// ─── Activity log (A-16) ───────────────────────────────────────────

export interface ActivityFilters { action: string; targetType: string; from: string; to: string }

export function ActivityView({ entries, filters, onFilters, state, hasMore, onLoadMore }: { entries: ActivityLogEntry[]; filters: ActivityFilters; onFilters: (f: ActivityFilters) => void; state: 'loading' | 'error' | 'ready'; hasMore: boolean; onLoadMore: () => void }) {
  const cols: Column<ActivityLogEntry>[] = [
    { key: 't', header: 'When', cell: (e) => <span className="whitespace-nowrap">{dateTime(e.createdAt)}</span> },
    { key: 'w', header: 'Who', cell: (e) => (e.actor ? <div className="flex flex-col"><span className="font-semibold">{e.actor.name ?? e.actor.email}</span><span className="text-xs text-muted">{e.actor.role.replace('_', ' ')}{e.ip ? ` · ${e.ip}` : ''}</span></div> : <span className="text-muted">System</span>) },
    { key: 'a', header: 'Action', cell: (e) => <code className="rounded bg-subtle px-1.5 py-0.5 text-xs">{e.action}</code> },
    { key: 'g', header: 'Target', cell: (e) => <span className="text-xs">{e.targetType} · <span className="font-mono">{e.targetId.slice(0, 8)}</span></span> },
    { key: 'c', header: 'Before → after', cell: (e) => <span className="block max-w-80 font-mono text-xs break-words text-muted">{JSON.stringify(e.before) ?? '—'} → <span className="text-ink">{JSON.stringify(e.after) ?? '—'}</span></span> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Activity log" subtitle="Every admin action, kept for a year." />
      <FilterBar>
        <Input aria-label="Action starts with" placeholder="Action, e.g. shop. or admin.invite" value={filters.action} onChange={(e) => onFilters({ ...filters, action: e.target.value })} className="h-10 w-64" />
        <Input aria-label="Target type" placeholder="Target type, e.g. shop" value={filters.targetType} onChange={(e) => onFilters({ ...filters, targetType: e.target.value })} className="h-10 w-48" />
        <label className="flex flex-col gap-1 text-sm font-medium">From<Input type="date" className="h-10" value={filters.from} onChange={(e) => onFilters({ ...filters, from: e.target.value })} /></label>
        <label className="flex flex-col gap-1 text-sm font-medium">To<Input type="date" className="h-10" value={filters.to} onChange={(e) => onFilters({ ...filters, to: e.target.value })} /></label>
      </FilterBar>
      <DataTable columns={cols} rows={entries} rowKey={(e) => e.id} state={state} hasMore={hasMore} onLoadMore={onLoadMore} empty="No entries." caption="Activity log" />
    </div>
  );
}
