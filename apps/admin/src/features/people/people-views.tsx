'use client';

import { adminTicketReplySchema, ticketRef, type AdminRole, type AdminTicket, type AdminTicketSummary, type AdminUserDetail, type AdminUserSummary, type LookupResult, type TicketStatus } from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, KeyValue, Select, Tabs, Textarea, cn } from '@adsapp/ui';
import { errorMessage } from '@adsapp/api';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useForm } from 'react-hook-form';
import { type Column, DataTable, FilterBar } from '@/components/data-table';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { When } from '@/components/when';
import { applyServerError } from '@/lib/forms';
import { ago, date, dateTime, phone, rupees } from '@/lib/format';

const USER_STATUS: Record<AdminUserSummary['status'], BadgeTone> = { active: 'success', blocked: 'danger', deleted: 'neutral' };
const canAct = (role: AdminRole) => role !== 'support';

export interface UserFilters {
  q: string;
  role: '' | 'user' | 'owner' | 'staff';
  status: '' | 'active' | 'blocked' | 'deleted';
}

/** Users (A-12). Support sees masked contacts — the API sends them masked. */
export function UsersView({ users, filters, onFilters, state, hasMore, onLoadMore, onRetry }: { users: AdminUserSummary[]; filters: UserFilters; onFilters: (f: UserFilters) => void; state: 'loading' | 'error' | 'ready'; hasMore: boolean; onLoadMore: () => void; onRetry: () => void }) {
  const columns: Column<AdminUserSummary>[] = [
    { key: 'name', header: 'Name', cell: (u) => <span className="font-semibold">{u.name ?? '—'}</span> },
    { key: 'contact', header: 'Contact', cell: (u) => <div className="flex flex-col"><span>{phone(u.phone) || '—'}</span><span className="text-xs text-muted">{u.email ?? ''}</span></div> },
    { key: 'role', header: 'Role', cell: (u) => <span className="capitalize">{u.role}{u.shop ? ` · ${u.shop.name}` : ''}</span> },
    { key: 'status', header: 'Status', cell: (u) => <div className="flex gap-1"><Badge tone={USER_STATUS[u.status]}>{u.status}</Badge>{!u.canReport && <Badge tone="warning">No reports</Badge>}</div> },
    { key: 'last', header: 'Last login', cell: (u) => (u.lastLoginAt ? <When>{ago(u.lastLoginAt)}</When> : '—') },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Users" subtitle="Customers, shop owners and staff logins." />
      <FilterBar>
        <Input aria-label="Search users" placeholder="Name, phone or email" value={filters.q} onChange={(e) => onFilters({ ...filters, q: e.target.value })} className="h-10 w-72" />
        <Select aria-label="Role" className="h-10 w-36" value={filters.role} onChange={(e) => onFilters({ ...filters, role: e.target.value as UserFilters['role'] })}>
          <option value="">Any role</option>
          <option value="user">Customers</option>
          <option value="owner">Owners</option>
          <option value="staff">Staff</option>
        </Select>
        <Select aria-label="Status" className="h-10 w-36" value={filters.status} onChange={(e) => onFilters({ ...filters, status: e.target.value as UserFilters['status'] })}>
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
          <option value="deleted">Deleted</option>
        </Select>
      </FilterBar>
      <DataTable columns={columns} rows={users} rowKey={(u) => u.id} rowHref={(u) => `/users/${u.id}`} state={state} onRetry={onRetry} hasMore={hasMore} onLoadMore={onLoadMore} empty="No users match." caption="Users" />
    </div>
  );
}

type UserAction = 'block' | 'unblock' | 'delete' | 'allow-reports' | 'stop-reports';

export function UserDetailView({ user, role, onAction }: { user: AdminUserDetail; role: AdminRole; onAction: (a: UserAction, reason: string) => Promise<void> }) {
  const [acting, setActing] = useState<UserAction | null>(null);
  const titles: Record<UserAction, string> = { block: 'Block this user?', unblock: 'Unblock this user?', delete: 'Delete this account on request?', 'allow-reports': 'Give back the report option?', 'stop-reports': 'Take away the report option?' };
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={user.name ?? 'User'} subtitle={`${user.role}${user.shop ? ` · ${user.shop.name}` : ''} · joined ${date(user.createdAt)}`} back={{ href: '/users', label: 'Back to users' }} actions={<Badge tone={USER_STATUS[user.status]}>{user.status}</Badge>} />
      {canAct(role) && user.status !== 'deleted' && (
        <Card className="flex flex-wrap gap-2 p-4">
          {user.status === 'active' ? <Button size="sm" variant="danger-soft" onClick={() => setActing('block')}>Block</Button> : <Button size="sm" onClick={() => setActing('unblock')}>Unblock</Button>}
          <Button size="sm" variant="outline" onClick={() => setActing(user.canReport ? 'stop-reports' : 'allow-reports')}>{user.canReport ? 'Take away report option' : 'Give back report option'}</Button>
          <Button size="sm" variant="ghost" className="text-danger" onClick={() => setActing('delete')}>Delete on request</Button>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <CardHeader title="Account" />
          <dl className="grid gap-3 sm:grid-cols-2">
            <KeyValue label="Phone">{phone(user.phone) || '—'}</KeyValue>
            <KeyValue label="Email">{user.email ?? '—'}</KeyValue>
            <KeyValue label="Orders">{user.counts.orders}</KeyValue>
            <KeyValue label="Coupons">{user.counts.coupons}</KeyValue>
            <KeyValue label="Follows">{user.counts.follows}</KeyValue>
            <KeyValue label="Reports filed">{user.counts.reports}</KeyValue>
          </dl>
          {user.follows.length > 0 && <p className="text-sm text-muted">Follows: {user.follows.map((f) => f.name).join(', ')}</p>}
        </Card>
        <Card className="flex flex-col gap-3 p-5">
          <CardHeader title="Recent orders" />
          {user.recentOrders.length === 0 ? <p className="text-sm text-muted">None.</p> : user.recentOrders.map((o) => (
            <p key={o.id} className="flex justify-between gap-2 text-sm"><span>#{o.number} · {o.shopName} · {o.status.replace(/_/g, ' ')}</span><span className="tabular-nums">{rupees(o.total)}</span></p>
          ))}
          <CardHeader title="Recent coupons" className="mt-2" />
          {user.recentCoupons.length === 0 ? <p className="text-sm text-muted">None.</p> : user.recentCoupons.map((c) => (
            <p key={c.claimId} className="text-sm"><span className="font-mono">{c.code}</span> · {c.offerTitle} · {c.shopName} · {c.status}</p>
          ))}
        </Card>
      </div>
      <ReasonDialog open={acting !== null} onClose={() => setActing(null)} title={acting ? titles[acting] : ''} body={acting === 'delete' ? 'Personal data is removed (DPDP Act). Shops keep anonymous counts. This cannot be undone.' : undefined} confirmLabel="Confirm" tone={acting === 'unblock' || acting === 'allow-reports' ? 'primary' : 'danger'} onConfirm={(r) => onAction(acting!, r)} />
    </div>
  );
}

/** Look-up (A-13): an order number (#10234), a coupon code, a phone, an email or an id. */
export function LookupView({ q, onSearch, result, state }: { q: string; onSearch: (q: string) => void; result: LookupResult | null; state: 'idle' | 'loading' | 'error' | 'ready' }) {
  const [value, setValue] = useState(q);
  const empty = result && result.orders.length + result.coupons.length + result.users.length === 0;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Look-up" subtitle="Order number, coupon code, phone, email or id." />
      <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); if (value.trim()) onSearch(value.trim()); }}>
        <Input aria-label="Search" value={value} onChange={(e) => setValue(e.target.value)} placeholder="#10234, K7MX4PQR, 98765 43210…" className="max-w-md" maxLength={64} />
        <Button type="submit" leftIcon={<Search className="size-4" />} loading={state === 'loading'}>Find</Button>
      </form>
      {state === 'error' && <Card className="p-4 text-danger">The search failed. Try again.</Card>}
      {empty && <Card><EmptyState title="Nothing found" body="Check the number or code and try again." /></Card>}
      {result?.orders.map((o) => (
        <Card key={o.id} className="flex flex-col gap-3 p-5">
          <CardHeader title={`Order #${o.number}`} action={<Badge tone="primary">{o.status.replace(/_/g, ' ')}</Badge>} />
          <p className="text-sm text-muted">{o.shop.name} · {o.customer.name ?? '—'} {phone(o.customer.phone)} · {o.area ?? ''} · {dateTime(o.createdAt)}</p>
          <p className="text-sm">{o.items.map((i) => `${i.quantity} × ${i.name}${i.variantLabel ? ` ${i.variantLabel}` : ''}`).join(', ')} · total {rupees(o.total)}</p>
          <ol className="flex flex-wrap gap-2 text-xs">
            {o.timeline.map((t) => <li key={t.status + t.at} className="rounded-full bg-subtle px-2.5 py-1">{t.status.replace(/_/g, ' ')} · {dateTime(t.at)}{t.reason ? ` · “${t.reason}”` : ''}</li>)}
          </ol>
        </Card>
      ))}
      {result?.coupons.map((c) => (
        <Card key={c.claimId} className="flex flex-col gap-1 p-5 text-sm">
          <p className="font-mono text-lg font-semibold">{c.code}</p>
          <p>{c.offer.title} · {c.shop.name} · <Badge tone={c.status === 'redeemed' ? 'success' : c.status === 'expired' ? 'neutral' : 'primary'}>{c.status}</Badge></p>
          <p className="text-muted">Claimed {dateTime(c.claimedAt)} by {c.customer.name ?? '—'} · expires {date(c.expiresAt)}{c.redeemedAt ? ` · redeemed ${dateTime(c.redeemedAt)} by ${c.redeemedBy ?? '—'}` : ''}</p>
        </Card>
      ))}
      {result?.users.map((u) => (
        <Card key={u.id} className="p-5 text-sm"><a href={`/users/${u.id}`} className="font-semibold hover:underline">{u.name ?? 'User'}</a> · {u.role} · {phone(u.phone) || u.email}</Card>
      ))}
    </div>
  );
}

const TICKET_TONE: Record<TicketStatus, BadgeTone> = { open: 'warning', in_progress: 'primary', resolved: 'success' };

/** Tickets (A-14). */
export function AdminTicketsView({ tickets, status, onStatus, assigned, onAssigned, state, hasMore, loadingMore, onLoadMore, onRetry }: { tickets: AdminTicketSummary[]; status: '' | TicketStatus; onStatus: (s: '' | TicketStatus) => void; assigned: '' | 'me' | 'unassigned'; onAssigned: (a: '' | 'me' | 'unassigned') => void; state: 'loading' | 'error' | 'ready'; hasMore?: boolean; loadingMore?: boolean; onLoadMore?: () => void; onRetry?: () => void }) {
  const columns: Column<AdminTicketSummary>[] = [
    { key: 'n', header: 'Ticket ID', cell: (t) => <span className="font-mono text-xs font-semibold whitespace-nowrap">{ticketRef(t.number)}</span> },
    { key: 's', header: 'Subject', cell: (t) => <div className="flex flex-col"><span className="font-semibold">{t.subject}</span><span className="text-xs text-muted">{t.createdBy.name ?? '—'} ({t.createdBy.role}){t.shop ? ` · ${t.shop.name}` : ''}</span></div> },
    { key: 'st', header: 'Status', cell: (t) => <Badge tone={TICKET_TONE[t.status]}>{t.status.replace('_', ' ')}</Badge> },
    { key: 'a', header: 'Assigned', cell: (t) => t.assignedTo?.name ?? <span className="text-muted">Nobody</span> },
    { key: 'u', header: 'Updated', cell: (t) => <When>{ago(t.updatedAt)}</When> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Support tickets" />
      <FilterBar>
        <Select aria-label="Status" className="h-10 w-40" value={status} onChange={(e) => onStatus(e.target.value as '' | TicketStatus)}>
          <option value="">Any status</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
        </Select>
        <Select aria-label="Assigned" className="h-10 w-44" value={assigned} onChange={(e) => onAssigned(e.target.value as '' | 'me' | 'unassigned')}>
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="unassigned">Unassigned</option>
        </Select>
      </FilterBar>
      <DataTable columns={columns} rows={tickets} rowKey={(t) => t.id} rowHref={(t) => `/tickets/${t.id}`} state={state} onRetry={onRetry} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={onLoadMore} empty="No tickets." caption="Tickets" />
    </div>
  );
}

export function AdminTicketView({ ticket, admins, onUpdate, onReply }: { ticket: AdminTicket; admins: { id: string; name: string | null }[]; onUpdate: (patch: { status?: TicketStatus; assignedToId?: string | null }) => Promise<void>; onReply: (body: string, internal: boolean) => Promise<void> }) {
  const form = useForm<{ body: string; internal: boolean }>({ resolver: standardSchemaResolver(adminTicketReplySchema) as never, defaultValues: { body: '', internal: false } });
  const [tab, setTab] = useState<'reply' | 'note'>('reply');
  // Status and assignee save on change; a refusal (role, unknown admin…) is shown, not dropped.
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  async function update(patch: { status?: TicketStatus; assignedToId?: string | null }) {
    setUpdating(true);
    setUpdateError(null);
    try {
      await onUpdate(patch);
    } catch (e) {
      setUpdateError(errorMessage(e));
    } finally {
      setUpdating(false);
    }
  }
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={ticket.subject} subtitle={`${ticketRef(ticket.number)} · from ${ticket.createdBy.name ?? '—'} (${ticket.createdBy.role})${ticket.shop ? ` · ${ticket.shop.name}` : ''}`} back={{ href: '/tickets', label: 'Back to tickets' }} />
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <label className="flex flex-col gap-1 text-sm font-medium">Status
          <Select className="h-10 w-40" value={ticket.status} disabled={updating} onChange={(e) => void update({ status: e.target.value as TicketStatus })}>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">Assigned to
          <Select className="h-10 w-48" value={ticket.assignedTo?.id ?? ''} disabled={updating} onChange={(e) => void update({ assignedToId: e.target.value || null })}>
            <option value="">Nobody</option>
            {admins.map((a) => <option key={a.id} value={a.id}>{a.name ?? a.id}</option>)}
          </Select>
        </label>
        {updateError && <p role="alert" className="basis-full text-sm text-danger">{updateError}</p>}
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        {ticket.messages.map((m) => (
          <div key={m.id} className={cn('flex max-w-[85%] flex-col gap-1 rounded-card px-4 py-3', m.internal ? 'self-end border border-dashed border-warning bg-warning-soft' : m.from === 'adsapp' ? 'self-end bg-primary-soft' : 'self-start bg-canvas')}>
            <p className="text-sm font-semibold">{m.authorName ?? (m.from === 'adsapp' ? 'Adsapp' : 'Customer')}{m.internal && ' · internal note'}</p>
            <p className="text-[15px] whitespace-pre-line">{m.body}</p>
            <p className="text-xs text-muted">{dateTime(m.createdAt)}</p>
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        <Tabs label="Write" value={tab} onChange={(t) => { setTab(t); form.setValue('internal', t === 'note'); }} items={[{ value: 'reply', label: 'Reply to customer' }, { value: 'note', label: 'Internal note' }]} />
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={form.handleSubmit(async (v) => {
            try {
              await onReply(v.body, tab === 'note');
              form.reset({ body: '', internal: tab === 'note' });
            } catch (e) {
              applyServerError(form, e);
            }
          })}
        >
          <Field label={tab === 'note' ? 'Only the team sees this' : 'The customer gets this by notification'} error={form.formState.errors.body?.message}>
            {(p) => <Textarea {...p} rows={4} maxLength={2000} {...form.register('body')} />}
          </Field>
          <Checkbox className="hidden" {...form.register('internal')} label="Internal" />
          <FormError errors={form.formState.errors} />
          <Button type="submit" className="self-end" loading={form.formState.isSubmitting}>{tab === 'note' ? 'Add note' : 'Send reply'}</Button>
        </form>
      </Card>
    </div>
  );
}
