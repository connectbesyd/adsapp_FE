'use client';

import { type AdminPayment, type AdminRole, type AdminSubscription, type PaymentStatus, type RevenueReport, revenueReportSchema } from '@adsapp/shared';
import { Avatar, Button, Card, CardHeader, cn, DateField, EmptyState, Field, Input, shortDate, Switch } from '@adsapp/ui';
import { CalendarPlus, Download, IndianRupee } from 'lucide-react';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { type Column, DataTable, RowActions } from '@/components/data-table';
import { FilterBar, FilterSelect, TabsBar, TabsWithSearch } from '@/components/filters';
import { BarChart3, Coins, CreditCard, FileText, Gift, Receipt } from '@/components/icons';
import { ListSearchBox, SearchNote } from '@/components/list-search';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { ShopBox, type ShopPick } from '@/components/shop-box';
import { StatusBadge, SubscriptionBadge, words } from '@/components/status';
import { Hero, HeroTile, RowTitle } from '@/components/tiles';
import { date, dateTime, rupees } from '@/lib/format';
import { type ListSearch, nothingFound } from '@/lib/list-search';

/** The chart library is ~100 KB: loaded only on the revenue page. */
const RevenueChart = dynamic(() => import('./revenue-chart').then((m) => m.RevenueChart), { ssr: false });

/** Money actions are the super admin's; admin and manager requests go to approvals (PRD §3). */
const moneyVerb = (role: AdminRole, verb: string) => (role === 'super_admin' ? verb : `Request ${verb.toLowerCase()}`);
const canMoney = (role: AdminRole) => role !== 'support';

export type SubView = 'all' | 'expiring' | 'payment_failed';
const SUB_TAB: Record<SubView, string> = { all: 'All', expiring: 'Expiring in 7 days', payment_failed: 'Payment failed' };

/** Subscriptions (A-06). */
export function SubscriptionsView({
  view,
  onView,
  search,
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
  search: ListSearch;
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
  const none = nothingFound(search, 'No subscriptions here.', view === 'all' ? undefined : `Only “${SUB_TAB[view]}” was searched. Look under “All” too.`);
  const columns: Column<AdminSubscription>[] = [
    {
      key: 'shop',
      header: 'Shop',
      cell: (s) => <RowTitle square name={s.shop.name} sub={words(s.kind === 'plan' ? `${s.planCode} plan` : 'Delivery add-on') + (s.manual ? ' · given' : '')} />,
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
          <TabsWithSearch
            tabs={<TabsBar<SubView> label="View" value={view} onChange={onView} items={(['all', 'expiring', 'payment_failed'] as const).map((value) => ({ value, label: SUB_TAB[value] }))} />}
            search={
              <ListSearchBox
                search={search}
                label="Search subscriptions"
                placeholder="Shop, owner, phone or email"
                heading="Shops"
                rows={subs}
                item={(s) => ({ key: s.shop.id, label: s.shop.name, icon: <Avatar name={s.shop.name} size="sm" /> })}
                onPick={(s) => search.onText(s.label)}
              />
            }
          />
        }
      />
      <SearchNote search={search} />
      <DataTable columns={columns} rows={subs} rowKey={(s) => s.id} rowHref={(s) => `/shops/${s.shop.id}`} state={state} onRetry={onRetry} hasMore={hasMore} onLoadMore={onLoadMore} empty={none.title} emptyBody={none.body} emptyIcon={<CreditCard className="size-6" />} caption="Subscriptions" />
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
  search,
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
  search: ListSearch;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry?: () => void;
  onRefund: (p: AdminPayment, amount: number | undefined, reason: string) => Promise<void>;
}) {
  const [refunding, setRefunding] = useState<AdminPayment | null>(null);
  const [amount, setAmount] = useState('');
  const none = nothingFound(search, 'No payments.', status ? `Only “${words(status)}” was searched. Choose “Any status” to search them all.` : undefined);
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
          <FilterBar
            search={
              <ListSearchBox
                search={search}
                label="Search payments"
                placeholder="Shop, person, invoice or payment ID"
                heading="Paid by"
                rows={payments}
                item={(p) => ({ key: p.shop?.id ?? p.payer?.id ?? p.id, label: payerName(p), sub: p.shop ? 'Shop' : 'Customer', icon: <Avatar name={payerName(p)} size="sm" /> })}
                onPick={(p) => search.onText(p.label)}
              />
            }
          >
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
      <SearchNote search={search} />
      <DataTable columns={columns} rows={payments} rowKey={(p) => p.id} state={state} onRetry={onRetry} hasMore={hasMore} onLoadMore={onLoadMore} empty={none.title} emptyBody={none.body} emptyIcon={<Receipt className="size-6" />} caption="Payments" />
      <ReasonDialog
        open={refunding !== null}
        onClose={() => {
          setRefunding(null);
          setAmount('');
        }}
        title={refunding ? `${moneyVerb(role, 'Refund')}: ${payerName(refunding)}` : ''}
        body={refunding ? `Paid ${rupees(refunding.amount)}, already refunded ${rupees(refunding.refundedAmount)}. ${REFUND_EFFECT[refunding.purpose] ?? ''}${role === 'super_admin' ? '' : ' It has to be approved first: small amounts by another admin, the rest by the super admin.'}` : undefined}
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

/** Revenue (A-08): net per day, month, package, district or state, with CSV export. The page is not for support. */
export function RevenueView({
  report,
  loading = false,
  shop,
  onShop,
  groupBy,
  onGroupBy,
  from,
  to,
  onRange,
  onExport,
  showTable,
  onShowTable,
}: {
  report: RevenueReport;
  /** Other dates or another shop are loading; the last figures stay meanwhile. */
  loading?: boolean;
  /** Only this shop's payments; null = every shop. */
  shop: ShopPick | null;
  onShop: (shop: ShopPick | null) => void;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
  from: string;
  to: string;
  onRange: (from: string, to: string) => void;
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
        actions={<Button variant="outline" leftIcon={<Download className="size-4" />} onClick={onExport}>Export CSV</Button>}
        below={
          <FilterBar
            search={
              <>
                <ShopBox label="Search revenue by shop" value={shop} onChange={onShop} />
                <div className="flex shrink-0 items-center gap-2 xl:w-auto!">
                  <DateField aria-label="From date" compact className="h-10 w-40 shrink max-sm:flex-1" max={to || undefined} value={from} onChange={(v) => onRange(v, to)} />
                  <span className="text-sm text-muted">to</span>
                  <DateField aria-label="To date" compact className="h-10 w-40 shrink max-sm:flex-1" min={from || undefined} value={to} onChange={(v) => onRange(from, v)} />
                </div>
              </>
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
      <div className={cn('flex flex-col gap-4 transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
        {/* The name comes with the figures, so it never stands over another shop's. */}
        <Hero eyebrow={`Net revenue · ${report.shop ? `${report.shop.name} · ` : ''}${date(report.from, false)} – ${date(report.to)}`} title={rupees(t.net)} tiles={3}>
          <HeroTile label="Gross" value={rupees(t.gross)} icon={Coins} />
          <HeroTile label="GST" value={rupees(t.gst)} icon={FileText} />
          <HeroTile label="Refunded" value={rupees(t.refunded)} icon={Receipt} />
        </Hero>
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <CardHeader title={`Net revenue by ${GROUP_LABEL[groupBy].toLowerCase()}`} action={<Switch label="Show as table" checked={showTable} onChange={onShowTable} />} />
          {report.rows.length === 0 ? (
            <EmptyState icon={<BarChart3 className="size-6" />} title={report.shop ? `${report.shop.name} paid nothing in this period` : 'No payments in this period'} />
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
