'use client';

import { type AdminPayment, type AdminRole, type AdminSubscription, type Approval, type PaymentStatus, type RevenueReport, revenueReportSchema } from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, DateField, EmptyState, Field, Input, Select, Tabs } from '@adsapp/ui';
import { CalendarPlus, Download, IndianRupee } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { type Column, DataTable, FilterBar } from '@/components/data-table';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { SubscriptionBadge } from '@/components/status';
import { date, dateTime, rupees } from '@/lib/format';

/** Money actions are the super admin's; admin and manager requests go to approvals (PRD §3). */
const moneyVerb = (role: AdminRole, verb: string) => (role === 'super_admin' ? verb : `Request ${verb.toLowerCase()}`);
const canMoney = (role: AdminRole) => role !== 'support';

export type SubView = 'all' | 'expiring' | 'payment_failed';

/** Subscriptions (A-06). */
export function SubscriptionsView({
  view,
  onView,
  subs,
  role,
  state,
  hasMore,
  onLoadMore,
  onExtend,
  onCancel,
  onGrant,
}: {
  view: SubView;
  onView: (v: SubView) => void;
  subs: AdminSubscription[];
  role: AdminRole;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onExtend: (s: AdminSubscription, days: number, reason: string) => Promise<void>;
  onCancel: (s: AdminSubscription, reason: string) => Promise<void>;
  onGrant?: () => void;
}) {
  const [acting, setActing] = useState<{ sub: AdminSubscription; kind: 'extend' | 'cancel' } | null>(null);
  const [days, setDays] = useState('7');
  const columns: Column<AdminSubscription>[] = [
    { key: 'shop', header: 'Shop', cell: (s) => <a href={`/shops/${s.shop.id}`} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>{s.shop.name}</a> },
    { key: 'what', header: 'What', cell: (s) => (s.kind === 'plan' ? `${s.planCode} plan` : 'Delivery add-on') + (s.manual ? ' · given' : '') },
    { key: 'status', header: 'Status', cell: (s) => <SubscriptionBadge status={s.status} /> },
    { key: 'period', header: 'Renews / ends', cell: (s) => (s.currentPeriodEnd ? `${date(s.currentPeriodEnd)}${s.cancelAtPeriodEnd ? ' (ends)' : ''}` : '—') },
    { key: 'amount', header: 'Per month', align: 'right', cell: (s) => rupees(s.amount) },
    {
      key: 'act',
      header: '',
      cell: (s) =>
        canMoney(role) && ['active', 'past_due'].includes(s.status) ? (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="ghost" onClick={() => setActing({ sub: s, kind: 'extend' })}>{moneyVerb(role, 'Extend')}</Button>
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setActing({ sub: s, kind: 'cancel' })}>{moneyVerb(role, 'Cancel')}</Button>
          </div>
        ) : null,
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Subscriptions" actions={role === 'super_admin' && onGrant && <Button onClick={onGrant}>Give a plan</Button>} />
      <Card className="px-4 pt-1">
        <Tabs<SubView> label="View" className="border-none" value={view} onChange={onView} items={[{ value: 'all', label: 'All' }, { value: 'expiring', label: 'Expiring in 7 days' }, { value: 'payment_failed', label: 'Payment failed' }]} />
      </Card>
      <DataTable columns={columns} rows={subs} rowKey={(s) => s.id} state={state} hasMore={hasMore} onLoadMore={onLoadMore} empty="No subscriptions here." caption="Subscriptions" />
      <ReasonDialog
        open={acting !== null}
        onClose={() => setActing(null)}
        title={acting ? `${moneyVerb(role, acting.kind === 'extend' ? 'Extend' : 'Cancel')}: ${acting.sub.shop.name}` : ''}
        body={role === 'super_admin' ? undefined : 'This goes to the super admin for approval.'}
        confirmLabel={role === 'super_admin' ? 'Confirm' : 'Send request'}
        tone={acting?.kind === 'cancel' ? 'danger' : 'primary'}
        onConfirm={(reason) => (acting!.kind === 'extend' ? onExtend(acting!.sub, Number(days), reason) : onCancel(acting!.sub, reason))}
      >
        {acting?.kind === 'extend' && (
          <Field label="Extra days (1–90)" required>{(p) => <Input icon={<CalendarPlus />} {...p} type="number" min={1} max={90} value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
        )}
      </ReasonDialog>
    </div>
  );
}

const PAY_TONE: Record<PaymentStatus, 'success' | 'danger' | 'neutral' | 'warning'> = { created: 'neutral', paid: 'success', failed: 'danger', refunded: 'warning', partially_refunded: 'warning' };

/** Payments (A-07). */
export function PaymentsView({
  payments,
  role,
  status,
  onStatus,
  state,
  hasMore,
  onLoadMore,
  onRefund,
}: {
  payments: AdminPayment[];
  role: AdminRole;
  status: '' | PaymentStatus;
  onStatus: (s: '' | PaymentStatus) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRefund: (p: AdminPayment, amount: number | undefined, reason: string) => Promise<void>;
}) {
  const [refunding, setRefunding] = useState<AdminPayment | null>(null);
  const [amount, setAmount] = useState('');
  const columns: Column<AdminPayment>[] = [
    { key: 'd', header: 'Date', cell: (p) => dateTime(p.paidAt ?? p.createdAt) },
    { key: 'shop', header: 'Paid by', cell: (p) => <PayerCell p={p} /> },
    { key: 'what', header: 'For', cell: (p) => p.description },
    { key: 'amt', header: 'Amount', align: 'right', cell: (p) => <div className="flex flex-col"><span>{rupees(p.amount)}</span><span className="text-xs text-muted">GST {rupees(p.gstAmount)}</span></div> },
    { key: 'st', header: 'Status', cell: (p) => <div className="flex flex-col gap-1"><Badge tone={PAY_TONE[p.status]}>{p.status.replace('_', ' ')}</Badge>{p.failureReason && <span className="text-xs text-danger">{p.failureReason}</span>}</div> },
    { key: 'ref', header: 'Razorpay · invoice', cell: (p) => <div className="flex flex-col text-xs"><span className="font-mono">{p.razorpayPaymentId ?? '—'}</span><span>{p.invoiceNumber ?? ''}</span></div> },
    { key: 'act', header: '', cell: (p) => (canMoney(role) && (p.status === 'paid' || p.status === 'partially_refunded') ? <Button size="sm" variant="ghost" onClick={() => setRefunding(p)}>{moneyVerb(role, 'Refund')}</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Payments" />
      <FilterBar>
        <Select aria-label="Status" className="h-10 w-44" value={status} onChange={(e) => onStatus(e.target.value as '' | PaymentStatus)}>
          <option value="">Any status</option>
          {(['paid', 'failed', 'refunded', 'partially_refunded', 'created'] as const).map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </Select>
      </FilterBar>
      <DataTable columns={columns} rows={payments} rowKey={(p) => p.id} state={state} hasMore={hasMore} onLoadMore={onLoadMore} empty="No payments." caption="Payments" />
      <ReasonDialog
        open={refunding !== null}
        onClose={() => {
          setRefunding(null);
          setAmount('');
        }}
        title={refunding ? `${moneyVerb(role, 'Refund')}: ${payerName(refunding)}` : ''}
        body={refunding ? `Paid ${rupees(refunding.amount)}, already refunded ${rupees(refunding.refundedAmount)}.${role === 'super_admin' ? '' : ' This goes to the super admin for approval.'}` : undefined}
        confirmLabel={role === 'super_admin' ? 'Refund' : 'Send request'}
        onConfirm={(reason) => onRefund(refunding!, amount ? Math.round(Number(amount) * 100) : undefined, reason)}
      >
        <Field label="Amount (₹)" optional hint="Leave empty to refund everything left.">{(p) => <Input icon={<IndianRupee />} {...p} type="number" inputMode="decimal" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
      </ReasonDialog>
    </div>
  );
}

export type GroupBy = RevenueReport['groupBy'];
/** Options come from the shared schema (places by pincode: district and state, no areas). */
const GROUP_LABEL: Record<GroupBy, string> = { day: 'Day', month: 'Month', plan: 'Package', district: 'District', state: 'State' };

/** Revenue (A-08): net per day, month, package, district or state, with CSV export (not for support). */
export function RevenueView({
  report,
  groupBy,
  onGroupBy,
  from,
  to,
  onRange,
  role,
  onExport,
  showTable,
  onShowTable,
}: {
  report: RevenueReport;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
  from: string;
  to: string;
  onRange: (from: string, to: string) => void;
  role: AdminRole;
  onExport: () => void;
  showTable: boolean;
  onShowTable: (v: boolean) => void;
}) {
  const t = report.totals;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Revenue" subtitle="Paid amounts incl. GST, minus refunds." actions={role !== 'support' && <Button variant="outline" leftIcon={<Download className="size-4" />} onClick={onExport}>Export CSV</Button>} />
      <FilterBar>
        <label className="flex flex-col gap-1 text-sm font-medium">Group by
          <Select className="h-10 w-36" value={groupBy} onChange={(e) => onGroupBy(e.target.value as GroupBy)}>
            {revenueReportSchema.shape.groupBy.options.map((g) => (
              <option key={g} value={g}>{GROUP_LABEL[g]}</option>
            ))}
          </Select>
        </label>
        <div className="flex flex-col gap-1 text-sm font-medium"><span aria-hidden>From</span><DateField aria-label="From date" compact className="h-10 w-44" max={to || undefined} value={from} onChange={(v) => onRange(v, to)} /></div>
        <div className="flex flex-col gap-1 text-sm font-medium"><span aria-hidden>To</span><DateField aria-label="To date" compact className="h-10 w-44" min={from || undefined} value={to} onChange={(v) => onRange(from, v)} /></div>
        <label className="flex h-10 items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-5 accent-primary" checked={showTable} onChange={(e) => onShowTable(e.target.checked)} />Show as table</label>
      </FilterBar>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Net', t.net], ['Gross', t.gross], ['GST', t.gst], ['Refunded', t.refunded]].map(([l, v]) => (
          <Card key={l as string} className="p-4">
            <p className="text-sm text-muted">{l}</p>
            <p className="text-2xl font-semibold tabular-nums">{rupees(v as number)}</p>
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <CardHeader title={`Net revenue by ${groupBy}`} className="mb-3" />
        {report.rows.length === 0 ? (
          <EmptyState title="No payments in this period" />
        ) : showTable ? (
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr><th className="py-2">{groupBy}</th><th className="py-2 text-right">Payments</th><th className="py-2 text-right">Gross</th><th className="py-2 text-right">Refunded</th><th className="py-2 text-right">Net</th></tr></thead>
            <tbody>{report.rows.map((r) => <tr key={r.key} className="border-t border-line"><td className="py-2">{r.label}</td><td className="py-2 text-right tabular-nums">{r.payments}</td><td className="py-2 text-right tabular-nums">{rupees(r.gross)}</td><td className="py-2 text-right tabular-nums">{rupees(r.refunded)}</td><td className="py-2 text-right font-semibold tabular-nums">{rupees(r.net)}</td></tr>)}</tbody>
          </table>
        ) : (
          <div className="h-72" role="img" aria-label={`Net revenue by ${groupBy}, total ${rupees(t.net)}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.rows} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="label" tickFormatter={(l: string) => (groupBy === 'day' ? l.slice(5) : l)} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} tickLine={false} axisLine={{ stroke: 'var(--color-line)' }} />
                <YAxis tickFormatter={(v: number) => `₹${Math.round(v / 100).toLocaleString('en-IN')}`} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={72} />
                <Tooltip
                  cursor={{ fill: 'var(--color-subtle)' }}
                  content={({ active, payload }) => {
                    const r = payload?.[0]?.payload as RevenueReport['rows'][number] | undefined;
                    if (!active || !r) return null;
                    return (
                      <div className="rounded-[8px] border border-line bg-surface px-3 py-2 shadow-pop">
                        <p className="font-semibold tabular-nums">{rupees(r.net)}</p>
                        <p className="text-xs text-muted">{r.label} · {r.payments} payments</p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="net" fill="#3862FD" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}

const APPROVAL_TEXT: Record<Approval['type'], string> = { refund: 'Refund', remove_content: 'Remove content', extend_subscription: 'Extend subscription', cancel_subscription: 'Cancel subscription' };

/** Approvals (A-15): the super admin decides; others see their own requests. */
export function ApprovalsView({ approvals, hasMore, loadingMore, onLoadMore, status, onStatus, role, onDecide }: { approvals: Approval[]; hasMore?: boolean; loadingMore?: boolean; onLoadMore?: () => void; status: Approval['status']; onStatus: (s: Approval['status']) => void; role: AdminRole; onDecide: (a: Approval, approve: boolean, note: string) => Promise<void> }) {
  const [deciding, setDeciding] = useState<{ a: Approval; approve: boolean } | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Approvals" subtitle={role === 'super_admin' ? 'Requests from admins, managers and support.' : 'Your requests to the super admin.'} />
      <Card className="px-4 pt-1">
        <Tabs label="Status" className="border-none" value={status} onChange={onStatus} items={[{ value: 'pending', label: 'Waiting' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} />
      </Card>
      {approvals.length === 0 ? (
        <Card><EmptyState title="Nothing here" /></Card>
      ) : (
        approvals.map((a) => (
          <Card key={a.id} className="flex flex-col gap-2 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">{APPROVAL_TEXT[a.type]}</Badge>
              <span className="text-sm text-muted">{a.targetType} · {dateTime(a.createdAt)}</span>
            </div>
            <p className="text-[15px]">“{a.reason}”</p>
            <p className="text-sm text-muted">
              Asked by {a.requestedBy.name ?? '—'} ({a.requestedBy.role})
              {a.type === 'refund' && typeof (a.payload as { amount?: number })?.amount === 'number' && ` · ${rupees((a.payload as { amount: number }).amount)}`}
            </p>
            {a.decidedBy && <p className="text-sm">Decided by {a.decidedBy.name ?? '—'}{a.decisionNote ? `: “${a.decisionNote}”` : ''}</p>}
            {role === 'super_admin' && a.status === 'pending' && (
              <div className="flex gap-2 pt-1">
                <Button size="sm" onClick={() => setDeciding({ a, approve: true })}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => setDeciding({ a, approve: false })}>Reject</Button>
              </div>
            )}
          </Card>
        ))
      )}
      <LoadMore hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore} />
      <ReasonDialog open={deciding !== null} onClose={() => setDeciding(null)} title={deciding?.approve ? 'Approve this request?' : 'Reject this request?'} body={deciding?.approve ? 'It happens now (a refund goes to Razorpay).' : undefined} confirmLabel={deciding?.approve ? 'Approve' : 'Reject'} tone={deciding?.approve ? 'primary' : 'danger'} required={false} onConfirm={(note) => onDecide(deciding!.a, deciding!.approve, note)} />
    </div>
  );
}

/** Shop payments have a shop; event payments are paid by a person (U-31). */
function payerName(p: AdminPayment): string {
  return p.shop?.name ?? p.payer?.name ?? 'A customer';
}

function PayerCell({ p }: { p: AdminPayment }) {
  if (p.shop) return <span className="font-semibold">{p.shop.name}</span>;
  return (
    <div className="flex flex-col">
      <span className="font-semibold">{p.payer?.name ?? 'Customer'}</span>
      <span className="text-xs text-muted">{p.purpose === 'event' ? (p.eventId ? 'Event post' : 'Event post (deleted)') : p.purpose === 'whatsapp_recharge' ? 'WhatsApp credits' : p.purpose.replace('_', ' ')}</span>
    </div>
  );
}
