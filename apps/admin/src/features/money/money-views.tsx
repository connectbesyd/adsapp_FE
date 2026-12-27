'use client';

import { type AdminPayment, type AdminRole, type AdminSubscription, type Approval, type PaymentStatus, type RevenueReport, revenueReportSchema } from '@adsapp/shared';
import { Button, Card, CardHeader, DateField, EmptyState, ErrorState, Field, Input, shortDate, Switch } from '@adsapp/ui';
import { CalendarPlus, Download, IndianRupee } from 'lucide-react';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { type Column, DataTable, RowActions } from '@/components/data-table';
import { FilterBar, FilterSelect, TabsBar } from '@/components/filters';
import { type AppIcon, BadgeCheck, BarChart3, CalendarPlus as CalendarPlusSolid, CalendarX2, Coins, CreditCard, FileText, Flag, Gift, Receipt } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { ContentLoading } from '@/components/page-state';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, SubscriptionBadge, words } from '@/components/status';
import { CardGrid, Hero, HeroTile, IconTile, RowTitle } from '@/components/tiles';
import { date, dateTime, rupees } from '@/lib/format';

/** The chart library is ~100 KB: loaded only on the revenue page. */
const RevenueChart = dynamic(() => import('./revenue-chart').then((m) => m.RevenueChart), { ssr: false });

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
  onRetry,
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
  onRetry?: () => void;
  onExtend: (s: AdminSubscription, days: number, reason: string) => Promise<void>;
  onCancel: (s: AdminSubscription, reason: string) => Promise<void>;
  onGrant?: () => void;
}) {
  const [acting, setActing] = useState<{ sub: AdminSubscription; kind: 'extend' | 'cancel' } | null>(null);
  const [days, setDays] = useState('7');
  const columns: Column<AdminSubscription>[] = [
    {
      key: 'shop',
      header: 'Shop',
      cell: (s) => (
        <Link href={`/shops/${s.shop.id}`} className="block w-fit hover:underline">
          <RowTitle square name={s.shop.name} sub={words(s.kind === 'plan' ? `${s.planCode} plan` : 'Delivery add-on') + (s.manual ? ' · given' : '')} />
        </Link>
      ),
    },
    { key: 'status', header: 'Status', phone: 'aside', cell: (s) => <SubscriptionBadge status={s.status} /> },
    { key: 'period', header: 'Renews / ends', className: '@4xl:whitespace-nowrap', cell: (s) => (s.currentPeriodEnd ? `${date(s.currentPeriodEnd)}${s.cancelAtPeriodEnd ? ' (ends)' : ''}` : '—') },
    { key: 'amount', header: 'Per month', align: 'right', cell: (s) => rupees(s.amount) },
    {
      key: 'act',
      header: '',
      phone: 'full',
      cell: (s) =>
        canMoney(role) && ['active', 'past_due'].includes(s.status) ? (
          <RowActions>
            <Button size="sm" variant="outline" onClick={() => setActing({ sub: s, kind: 'extend' })}>{moneyVerb(role, 'Extend')}</Button>
            <Button size="sm" variant="danger-soft" onClick={() => setActing({ sub: s, kind: 'cancel' })}>{moneyVerb(role, 'Cancel')}</Button>
          </RowActions>
        ) : null,
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Subscriptions"
        actions={role === 'super_admin' && onGrant && <Button leftIcon={<Gift className="size-[18px]" />} onClick={onGrant}>Give a plan</Button>}
        below={
          <TabsBar<SubView>
            label="View"
            value={view}
            onChange={onView}
            items={[
              { value: 'all', label: 'All' },
              { value: 'expiring', label: 'Expiring in 7 days' },
              { value: 'payment_failed', label: 'Payment failed' },
            ]}
          />
        }
      />
      <DataTable columns={columns} rows={subs} rowKey={(s) => s.id} state={state} onRetry={onRetry} hasMore={hasMore} onLoadMore={onLoadMore} empty="No subscriptions here." emptyIcon={<CreditCard className="size-6" />} caption="Subscriptions" />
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

/** What a refund does besides sending the money back. */
const REFUND_EFFECT: Partial<Record<AdminPayment['purpose'], string>> = {
  subscription: 'The package keeps running: cancel the subscription too if it should end.',
  event: 'The event post stays up: remove it under Reports if it should go.',
};

/** Payments (A-07). */
export function PaymentsView({
  payments,
  role,
  status,
  onStatus,
  state,
  hasMore,
  onLoadMore,
  onRetry,
  onRefund,
}: {
  payments: AdminPayment[];
  role: AdminRole;
  status: '' | PaymentStatus;
  onStatus: (s: '' | PaymentStatus) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry?: () => void;
  onRefund: (p: AdminPayment, amount: number | undefined, reason: string) => Promise<void>;
}) {
  const [refunding, setRefunding] = useState<AdminPayment | null>(null);
  const [amount, setAmount] = useState('');
  const columns: Column<AdminPayment>[] = [
    { key: 'shop', header: 'Paid by', cell: (p) => <PayerCell p={p} /> },
    { key: 'd', header: 'Date', cell: (p) => <span className="whitespace-nowrap">{dateTime(p.paidAt ?? p.createdAt)}</span> },
    { key: 'what', header: 'For', cell: (p) => p.description },
    {
      key: 'amt',
      header: 'Amount',
      align: 'right',
      cell: (p) => (
        <div className="flex flex-col">
          <span className="font-bold">{rupees(p.amount)}</span>
          <span className="text-xs text-muted">GST {rupees(p.gstAmount)}</span>
        </div>
      ),
    },
    {
      key: 'st',
      header: 'Status',
      phone: 'aside',
      cell: (p) => (
        <div className="flex flex-col items-start gap-1 @max-4xl:max-w-36 @max-4xl:items-end @max-4xl:text-right">
          <StatusBadge tone={PAY_TONE[p.status]}>{words(p.status)}</StatusBadge>
          {p.failureReason && <span className="text-xs text-danger">{p.failureReason}</span>}
        </div>
      ),
    },
    {
      key: 'ref',
      header: 'Razorpay · invoice',
      cell: (p) => (
        <div className="flex flex-col text-xs">
          <span className="font-mono break-all">{p.razorpayPaymentId ?? '—'}</span>
          <span>{p.invoiceNumber ?? ''}</span>
        </div>
      ),
    },
    {
      key: 'act',
      header: '',
      phone: 'full',
      cell: (p) =>
        canMoney(role) && (p.status === 'paid' || p.status === 'partially_refunded') ? (
          <RowActions>
            <Button size="sm" variant="outline" onClick={() => setRefunding(p)}>{moneyVerb(role, 'Refund')}</Button>
          </RowActions>
        ) : null,
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Payments"
        below={
          <FilterBar>
            <FilterSelect
              label="Status"
              any="Any status"
              value={status}
              onChange={onStatus}
              options={(['paid', 'failed', 'refunded', 'partially_refunded', 'created'] as const).map((value) => ({ value, label: words(value) }))}
            />
          </FilterBar>
        }
      />
      <DataTable columns={columns} rows={payments} rowKey={(p) => p.id} state={state} onRetry={onRetry} hasMore={hasMore} onLoadMore={onLoadMore} empty="No payments." emptyIcon={<Receipt className="size-6" />} caption="Payments" />
      <ReasonDialog
        open={refunding !== null}
        onClose={() => {
          setRefunding(null);
          setAmount('');
        }}
        title={refunding ? `${moneyVerb(role, 'Refund')}: ${payerName(refunding)}` : ''}
        body={refunding ? `Paid ${rupees(refunding.amount)}, already refunded ${rupees(refunding.refundedAmount)}. ${REFUND_EFFECT[refunding.purpose] ?? ''}${role === 'super_admin' ? '' : ' This goes to the super admin for approval.'}` : undefined}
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
      <PageHeader
        title="Revenue"
        subtitle="Paid amounts incl. GST, minus refunds."
        actions={role !== 'support' && <Button variant="outline" leftIcon={<Download className="size-4" />} onClick={onExport}>Export CSV</Button>}
        below={
          <FilterBar
            search={
              <div className="flex items-center gap-2 xl:w-auto!">
                <DateField aria-label="From date" compact className="h-10 w-40 shrink max-sm:flex-1" max={to || undefined} value={from} onChange={(v) => onRange(v, to)} />
                <span className="text-sm text-muted">to</span>
                <DateField aria-label="To date" compact className="h-10 w-40 shrink max-sm:flex-1" min={from || undefined} value={to} onChange={(v) => onRange(from, v)} />
              </div>
            }
          >
            <FilterSelect
              label="Group by"
              value={groupBy}
              onChange={(g) => g && onGroupBy(g)}
              options={revenueReportSchema.shape.groupBy.options.map((value) => ({ value, label: `By ${GROUP_LABEL[value].toLowerCase()}` }))}
            />
          </FilterBar>
        }
      />
      <Hero eyebrow={`Net revenue · ${date(from, false)} – ${date(to)}`} title={rupees(t.net)} tiles={3}>
        <HeroTile label="Gross" value={rupees(t.gross)} icon={Coins} />
        <HeroTile label="GST" value={rupees(t.gst)} icon={FileText} />
        <HeroTile label="Refunded" value={rupees(t.refunded)} icon={Receipt} />
      </Hero>
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <CardHeader title={`Net revenue by ${GROUP_LABEL[groupBy].toLowerCase()}`} action={<Switch label="Show as table" checked={showTable} onChange={onShowTable} />} />
        {report.rows.length === 0 ? (
          <EmptyState icon={<BarChart3 className="size-6" />} title="No payments in this period" />
        ) : showTable ? (
          <div className="-mx-4 overflow-x-auto sm:-mx-5">
            <table className="w-full text-sm whitespace-nowrap">
              <thead className="bg-subtle text-left text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-bold">{GROUP_LABEL[groupBy]}</th>
                  {['Payments', 'Gross', 'Refunded', 'Net'].map((h) => <th key={h} scope="col" className="px-5 py-3 text-right font-bold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.key} className="border-t border-line">
                    <th scope="row" className="px-5 py-2.5 text-left font-medium">{groupBy === 'day' ? shortDate(r.label) : r.label}</th>
                    <td className="px-5 py-2.5 text-right tabular-nums">{r.payments}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{rupees(r.gross)}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{rupees(r.refunded)}</td>
                    <td className="px-5 py-2.5 text-right font-bold tabular-nums">{rupees(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-72" role="img" aria-label={`Net revenue by ${GROUP_LABEL[groupBy].toLowerCase()}, total ${rupees(t.net)}`}>
            <RevenueChart rows={report.rows} groupBy={groupBy} />
          </div>
        )}
      </Card>
    </div>
  );
}

const APPROVAL_TEXT: Record<Approval['type'], string> = { refund: 'Refund', remove_content: 'Remove content', extend_subscription: 'Extend subscription', cancel_subscription: 'Cancel subscription' };
const APPROVAL_ICON: Record<Approval['type'], AppIcon> = { refund: Receipt, remove_content: Flag, extend_subscription: CalendarPlusSolid, cancel_subscription: CalendarX2 };
const APPROVAL_STATE: Record<Approval['status'], { label: string; tone: 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

/** An owner's own refund request comes from cancel-and-refund, which already ended the package. */
function decisionEffect(a: Approval, approve: boolean): string | undefined {
  if (approve) return 'It happens now (a refund goes to Razorpay).';
  return a.type === 'refund' && a.requestedBy.role === 'owner'
    ? 'The owner cancelled within 48 hours and was promised this refund. Rejecting gives the package back until the end of the paid month and tells the owner.'
    : undefined;
}

/** Approvals (A-15): the super admin decides; others see their own requests. */
export function ApprovalsView({ approvals, state, onRetry, hasMore, loadingMore, onLoadMore, status, onStatus, role, onDecide }: { approvals: Approval[]; state: 'loading' | 'error' | 'ready'; onRetry: () => void; hasMore?: boolean; loadingMore?: boolean; onLoadMore?: () => void; status: Approval['status']; onStatus: (s: Approval['status']) => void; role: AdminRole; onDecide: (a: Approval, approve: boolean, note: string) => Promise<void> }) {
  const [deciding, setDeciding] = useState<{ a: Approval; approve: boolean } | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Approvals"
        subtitle={role === 'super_admin' ? 'Requests from admins, managers and support.' : 'Your requests to the super admin.'}
        below={
          <TabsBar
            label="Status"
            value={status}
            onChange={onStatus}
            items={[
              { value: 'pending', label: 'Waiting' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />
        }
      />
      {state === 'loading' ? (
        <ContentLoading />
      ) : state === 'error' ? (
        <Card><ErrorState onRetry={onRetry} /></Card>
      ) : approvals.length === 0 ? (
        <Card>
          <EmptyState icon={<BadgeCheck className="size-6" />} title={status === 'pending' ? 'Nothing is waiting' : 'Nothing here'} />
        </Card>
      ) : (
        <CardGrid>
          {approvals.map((a) => (
            <Card key={a.id} className="flex flex-col gap-3 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <IconTile icon={APPROVAL_ICON[a.type]} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] leading-6 font-bold">{APPROVAL_TEXT[a.type]}</h2>
                  <p className="text-sm text-muted">
                    {words(a.targetType)} · {dateTime(a.createdAt)}
                  </p>
                </div>
                <StatusBadge tone={APPROVAL_STATE[a.status].tone}>{APPROVAL_STATE[a.status].label}</StatusBadge>
              </div>
              <p className="rounded-[14px] bg-subtle px-4 py-3 text-[15px] break-words">“{a.reason}”</p>
              <p className="text-sm text-muted">
                Asked by <span className="font-semibold text-ink">{a.requestedBy.name ?? '—'}</span> ({a.requestedBy.role.replace('_', ' ')})
                {a.type === 'refund' && typeof (a.payload as { amount?: number })?.amount === 'number' && (
                  <>
                    {' '}
                    · <span className="font-semibold text-ink tabular-nums">{rupees((a.payload as { amount: number }).amount)}</span>
                  </>
                )}
              </p>
              {a.decidedBy && <p className="text-sm">Decided by {a.decidedBy.name ?? '—'}{a.decisionNote ? `: “${a.decisionNote}”` : ''}</p>}
              {role === 'super_admin' && a.status === 'pending' && (
                <div className="flex gap-2 border-t border-line pt-3">
                  <Button size="sm" onClick={() => setDeciding({ a, approve: true })}>Approve</Button>
                  <Button size="sm" variant="outline" onClick={() => setDeciding({ a, approve: false })}>Reject</Button>
                </div>
              )}
            </Card>
          ))}
        </CardGrid>
      )}
      <LoadMore hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore} />
      <ReasonDialog open={deciding !== null} onClose={() => setDeciding(null)} title={deciding?.approve ? 'Approve this request?' : 'Reject this request?'} body={deciding ? decisionEffect(deciding.a, deciding.approve) : undefined} confirmLabel={deciding?.approve ? 'Approve' : 'Reject'} tone={deciding?.approve ? 'primary' : 'danger'} required={false} onConfirm={(note) => onDecide(deciding!.a, deciding!.approve, note)} />
    </div>
  );
}

/** Shop payments have a shop; event payments are paid by a person (U-31). */
function payerName(p: AdminPayment): string {
  return p.shop?.name ?? p.payer?.name ?? 'A customer';
}

function PayerCell({ p }: { p: AdminPayment }) {
  if (p.shop) return <RowTitle square name={p.shop.name} sub="Shop" />;
  const kind = p.purpose === 'event' ? (p.eventId ? 'Event post' : 'Event post (deleted)') : p.purpose === 'whatsapp_recharge' ? 'WhatsApp credits' : words(p.purpose);
  return <RowTitle name={p.payer?.name ?? 'Customer'} sub={kind} />;
}
