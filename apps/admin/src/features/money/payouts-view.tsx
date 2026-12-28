'use client';

import { type AdminPayout, type AdminRole, type CreatorsDue, type RecordPayoutInput } from '@adsapp/shared';
import { Avatar, Badge, Button } from '@adsapp/ui';
import { useState } from 'react';
import { type Column, DataTable, RowActions } from '@/components/data-table';
import { BadgeCheck, CalendarDays, Coins, Receipt, Users } from '@/components/icons';
import { FilterBar } from '@/components/filters';
import { ListSearchBox, SearchNote } from '@/components/list-search';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { RowTitle, StatTile } from '@/components/tiles';
import { date, rupees } from '@/lib/format';
import { type ListSearch, nothingFound } from '@/lib/list-search';
import { creatorName, type DueCreator, PayoutSheet } from './payout-sheet';

/** One list of the page, as its query has it. */
interface Listing<T> {
  items: T[];
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  /** One box searches both lists; each has its own answer. */
  search: ListSearch;
}

/**
 * Creator payouts (A-08, 28 Dec 2026): once a month the super admin sends what is due by bank transfer
 * and writes it down here. Managers and admins can see it. Bank details are not kept in Adsapp.
 */
export function PayoutsView({
  role,
  due,
  totals,
  payouts,
  onRecord,
  onCancel,
}: {
  role: AdminRole;
  due: Listing<DueCreator>;
  /** Of all creators, whatever is searched. Undefined: not loaded yet. */
  totals: Pick<CreatorsDue, 'creators' | 'totalDue'> | undefined;
  payouts: Listing<AdminPayout>;
  onRecord: (input: RecordPayoutInput) => Promise<unknown>;
  onCancel: (id: string, reason: string) => Promise<unknown>;
}) {
  const [paying, setPaying] = useState<DueCreator | null>(null);
  const [cancelling, setCancelling] = useState<AdminPayout | null>(null);
  const pays = role === 'super_admin';
  const noneDue = nothingFound(due.search, 'Nobody is due anything');
  const nonePaid = nothingFound(payouts.search, 'No payments written down yet');

  const dueColumns: Column<DueCreator>[] = [
    { key: 'creator', header: 'Creator', cell: (d) => <RowTitle name={creatorName(d.creator)} sub={d.creator.name && d.creator.channelHandle} /> },
    // A creator who was stopped still gets what they earned before.
    { key: 'status', header: 'Status', phone: 'aside', cell: (d) => (d.creator.status === 'active' ? <Badge tone="success">Active</Badge> : <Badge tone="warning">{words(d.creator.status)}</Badge>) },
    { key: 'due', header: 'Due now', align: 'right', cell: (d) => <span className="font-bold">{rupees(d.due)}</span> },
    { key: 'pending', header: 'Still pending', align: 'right', cell: (d) => rupees(d.pending) },
    { key: 'paid', header: 'Paid so far', align: 'right', cell: (d) => rupees(d.paid) },
    { key: 'last', header: 'Last paid', className: '@4xl:whitespace-nowrap', cell: (d) => (d.lastPaidOn ? date(d.lastPaidOn) : 'Never') },
    ...(pays
      ? [
          {
            key: 'act',
            header: '',
            phone: 'full',
            cell: (d) => (
              <RowActions>
                <Button size="sm" onClick={() => setPaying(d)}>
                  Write down payment
                </Button>
              </RowActions>
            ),
          } satisfies Column<DueCreator>,
        ]
      : []),
  ];

  const paidColumns: Column<AdminPayout>[] = [
    { key: 'creator', header: 'Creator', cell: (p) => <RowTitle name={creatorName(p.creator)} sub={`Written down by ${p.recordedBy.name ?? 'the super admin'}`} /> },
    {
      key: 'status',
      header: 'Status',
      phone: 'aside',
      cell: (p) => <StatusBadge tone={p.cancelled ? 'neutral' : 'success'}>{p.cancelled ? 'Cancelled' : 'Paid'}</StatusBadge>,
    },
    { key: 'amount', header: 'Amount', align: 'right', cell: (p) => <span className={p.cancelled ? 'text-muted line-through' : 'font-bold'}>{rupees(p.amount)}</span> },
    { key: 'day', header: 'Paid on', className: '@4xl:whitespace-nowrap', cell: (p) => date(p.paidOn) },
    {
      key: 'reference',
      header: 'Bank reference',
      cell: (p) => (
        <div className="flex flex-col">
          <span className="font-mono text-[13px] break-all">{p.reference}</span>
          {(p.cancelled || p.note) && <span className="text-muted text-xs">{p.cancelled ? `Cancelled: ${p.cancelled.reason}` : p.note}</span>}
        </div>
      ),
    },
    ...(pays
      ? [
          {
            key: 'act',
            header: '',
            phone: 'full',
            cell: (p) =>
              p.cancelled ? null : (
                <RowActions>
                  <Button size="sm" variant="outline" onClick={() => setCancelling(p)}>
                    Wrong entry
                  </Button>
                </RowActions>
              ),
          } satisfies Column<AdminPayout>,
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Creator payouts"
        subtitle={pays ? 'Once a month: send the money by bank transfer, then write it down here.' : 'What creators are due, and what the super admin paid them.'}
        below={
          <FilterBar
            search={
              <ListSearchBox
                search={{ ...due.search, searching: due.search.searching || payouts.search.searching, closest: due.search.closest || payouts.search.closest }}
                label="Search creators and payments"
                placeholder="Creator, channel, code or bank reference"
                heading="Creators"
                rows={[...due.items, ...payouts.items].map((r) => r.creator)}
                item={(c) => ({ key: c.id, label: creatorName(c), icon: <Avatar name={creatorName(c)} size="sm" /> })}
                onPick={(c) => due.search.onText(c.label)}
              />
            }
          />
        }
      />
      <div className="grid grid-cols-2 gap-3 md:max-w-xl">
        <StatTile label="Due now" value={totals ? rupees(totals.totalDue) : '–'} icon={Coins} sub="All creators together" />
        <StatTile label="Creators to pay" value={totals ? totals.creators.toLocaleString('en-IN') : '–'} icon={Users} />
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold">
          <CalendarDays className="text-primary-ink size-5" aria-hidden /> To pay
        </h2>
        <SearchNote search={due.search} />
        <DataTable
          columns={dueColumns}
          rows={due.items}
          rowKey={(d) => d.creator.id}
          state={due.state}
          onRetry={due.onRetry}
          hasMore={due.hasMore}
          loadingMore={due.loadingMore}
          onLoadMore={due.onLoadMore}
          empty={noneDue.title}
          emptyBody="A share is due 48 hours after a referred shop paid its first package."
          emptyIcon={<BadgeCheck className="size-6" />}
          caption="Creators to pay"
        />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold">
          <Receipt className="text-primary-ink size-5" aria-hidden /> Paid
        </h2>
        <SearchNote search={payouts.search} />
        <DataTable
          columns={paidColumns}
          rows={payouts.items}
          rowKey={(p) => p.id}
          state={payouts.state}
          onRetry={payouts.onRetry}
          hasMore={payouts.hasMore}
          loadingMore={payouts.loadingMore}
          onLoadMore={payouts.onLoadMore}
          empty={nonePaid.title}
          emptyIcon={<Receipt className="size-6" />}
          caption="Payments to creators"
        />
      </section>
      <PayoutSheet due={paying} onClose={() => setPaying(null)} onRecord={onRecord} />
      <ReasonDialog
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        title={cancelling ? `Cancel ${rupees(cancelling.amount)} to ${creatorName(cancelling.creator)}?` : ''}
        body="Only for an entry made by mistake: it counts as not paid again and the creator is told. It moves no money in the bank."
        confirmLabel="Cancel this entry"
        onConfirm={async (reason) => void (await onCancel(cancelling!.id, reason))}
      />
    </div>
  );
}
