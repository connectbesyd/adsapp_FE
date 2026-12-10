'use client';

import { errorMessage } from '@adsapp/api';
import {
  type ActivityLogEntry,
  type AdminAccount,
  type AdminAccountList,
  type AdminCategory,
  type AdminRole,
  inviteAdminSchema,
  type InviteAdminInput,
} from '@adsapp/shared';
import { Badge, Button, Field, Input, Notice, Select, Sheet } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ROLE_LABEL } from '@/components/admin-shell';
import { type Column, DataTable, FilterBar } from '@/components/data-table';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { applyServerError } from '@/lib/forms';
import { dateTime } from '@/lib/format';

// ─── Categories (A-10) ─────────────────────────────────────────────

/**
 * Shop categories. There are no cities or areas: shops can be anywhere in
 * India, and places are pincodes with live shops, built by the server.
 */
export function CategoriesView({ categories, role, onToggleCategory }: { categories: AdminCategory[]; role: AdminRole; onToggleCategory: (c: AdminCategory) => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const editable = role !== 'support';
  const run = (p: Promise<void>) => p.catch((e: unknown) => setError(errorMessage(e)));
  const catCols: Column<AdminCategory>[] = [
    { key: 'o', header: 'Order', align: 'right', cell: (c) => c.sortOrder },
    { key: 'n', header: 'Category', cell: (c) => <div className="flex flex-col"><span className="font-semibold">{c.name}</span><span className="text-xs text-muted">{c.slug} · icon {c.icon ?? '—'}</span></div> },
    { key: 's', header: 'Shops', align: 'right', cell: (c) => c.shopCount },
    { key: 'st', header: 'Status', cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Off'}</Badge> },
    { key: 'x', header: '', cell: (c) => (editable ? <Button size="sm" variant="ghost" onClick={() => void run(onToggleCategory(c))}>{c.isActive ? 'Switch off' : 'Switch on'}</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Categories" subtitle="Shops can be anywhere in India. Places are pincodes with live shops; the server builds them every hour." />
      {error && <Notice tone="danger">{error}</Notice>}
      <DataTable columns={catCols} rows={categories} rowKey={(c) => c.id} caption="Categories" />
    </div>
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
