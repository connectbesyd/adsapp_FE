'use client';

import { type AdminRole, type Approval } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState } from '@adsapp/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TabsBar, TabsWithSearch } from '@/components/filters';
import { type AppIcon, BadgeCheck, CalendarPlus, CalendarX2, Flag, Phone, Receipt } from '@/components/icons';
import { ListSearchBox, SearchNote } from '@/components/list-search';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ContentLoading } from '@/components/page-state';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { CardGrid, IconTile } from '@/components/tiles';
import { dateTime, rupees } from '@/lib/format';
import { type ListSearch, nothingFound } from '@/lib/list-search';
import { approvalChange, ApprovalFacts } from './approval-facts';

const TEXT: Record<Approval['type'], string> = { refund: 'Refund', remove_content: 'Remove content', extend_subscription: 'Extend subscription', cancel_subscription: 'Cancel subscription', change_phone: 'Lost phone number' };
/** Support can ask for a post to be taken down for a while, or for good. */
const titleOf = (a: Approval) => (a.target?.change.suspend || a.target?.change.eventAction === 'pause' ? 'Suspend content' : TEXT[a.type]);
/** The person or shop it is about. */
const whoOf = ({ target }: Approval) => target?.account?.name ?? target?.shop?.name ?? target?.poster?.name ?? undefined;
const aboutOf = (a: Approval) => whoOf(a) ?? a.target?.title ?? a.requestedBy.name ?? 'Request';
const ICON: Record<Approval['type'], AppIcon> = { refund: Receipt, remove_content: Flag, extend_subscription: CalendarPlus, cancel_subscription: CalendarX2, change_phone: Phone };
const STATE: Record<Approval['status'], { label: string; tone: 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

/** What each role finds here: the API sends what a person can decide, and what they asked for. */
const SUBTITLE: Record<AdminRole, string> = {
  super_admin: 'Requests from admins, managers and support.',
  admin: 'Refunds and lost phone numbers, and your own requests.',
  manager: 'Lost phone numbers, and your own requests.',
  support: 'Your own requests.',
};

/** The API says who may decide (28 Dec 2026); one older than the panel let only the super admin. */
const decidable = (a: Approval, role: AdminRole) => a.canDecide ?? role === 'super_admin';

/** Who a waiting request is for, when it isn't the person reading. */
function waitsFor(a: Approval, role: AdminRole): string {
  if (a.type === 'change_phone') return role === 'support' ? 'Waits for a manager or above.' : 'You asked for this, so another manager or above decides it.';
  if (a.type === 'refund' && role === 'admin') return 'Waits for the super admin: it is your own request, or more than an admin can approve.';
  return a.type === 'refund' ? 'Waits for an admin or the super admin.' : 'Waits for the super admin.';
}

export type Decide = (a: Approval, approve: boolean, note: string) => Promise<void>;

/** Said again in the dialog, so nobody approves the wrong card. */
function decisionEffect(a: Approval, approve: boolean): string | undefined {
  if (approve) {
    const change = approvalChange(a);
    const who = a.target?.account?.name ?? a.target?.shop?.name ?? a.target?.poster?.name;
    return change ? `${who ? `${who}: ` : ''}${change}. It happens now.` : 'It happens now (a refund goes to Razorpay).';
  }
  // An owner's own refund request comes from cancel-and-refund, which already ended the package.
  return a.type === 'refund' && a.requestedBy.role === 'owner'
    ? 'The owner cancelled within 48 hours and was promised this refund. Rejecting gives the package back until the end of the paid month and tells the owner.'
    : undefined;
}

function ApprovalCard({ a, role, linked, onDecide }: { a: Approval; role: AdminRole; /** In the list the title opens the request's own page. */ linked?: boolean; onDecide: (approve: boolean) => void }) {
  // An API older than the panel sends no details; the amount was in the request itself.
  const oldAmount = a.target === undefined && a.type === 'refund' ? (a.payload as { amount?: number } | null)?.amount : undefined;
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <IconTile icon={ICON[a.type]} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-6 font-bold">
            {linked ? (
              <Link href={`/approvals/${a.id}`} className="hover:underline">
                {titleOf(a)}
              </Link>
            ) : (
              titleOf(a)
            )}
          </h2>
          <p className="text-muted text-sm">
            {words(a.targetType)} · {dateTime(a.createdAt)}
          </p>
        </div>
        <StatusBadge tone={STATE[a.status].tone}>{STATE[a.status].label}</StatusBadge>
      </div>
      <ApprovalFacts approval={a} />
      <div className="flex flex-col gap-2">
        <p className="bg-subtle rounded-[14px] px-4 py-3 text-[15px] break-words">“{a.reason}”</p>
        <p className="text-muted text-sm">
          Asked by <span className="text-ink font-semibold">{a.requestedBy.name ?? '—'}</span> ({a.requestedBy.role.replace('_', ' ')})
          {typeof oldAmount === 'number' && (
            <>
              {' '}
              · <span className="text-ink font-semibold tabular-nums">{rupees(oldAmount)}</span>
            </>
          )}
        </p>
      </div>
      {a.decidedBy && (
        <p className="text-sm">
          Decided by {a.decidedBy.name ?? '—'}
          {a.decisionNote ? `: “${a.decisionNote}”` : ''}
        </p>
      )}
      {a.status === 'pending' && !decidable(a, role) && <p className="border-line text-muted border-t pt-3 text-sm">{waitsFor(a, role)}</p>}
      {a.status === 'pending' && decidable(a, role) && (
        <div className="border-line flex gap-2 border-t pt-3">
          <Button size="sm" onClick={() => onDecide(true)}>
            Approve
          </Button>
          <Button size="sm" variant="outline" onClick={() => onDecide(false)}>
            Reject
          </Button>
        </div>
      )}
    </Card>
  );
}

function DecideDialog({ deciding, onClose, onDecide }: { deciding: { a: Approval; approve: boolean } | null; onClose: () => void; onDecide: Decide }) {
  return (
    <ReasonDialog
      open={deciding !== null}
      onClose={onClose}
      title={deciding?.approve ? 'Approve this request?' : 'Reject this request?'}
      body={deciding ? decisionEffect(deciding.a, deciding.approve) : undefined}
      confirmLabel={deciding?.approve ? 'Approve' : 'Reject'}
      tone={deciding?.approve ? 'primary' : 'danger'}
      required={false}
      onConfirm={(note) => onDecide(deciding!.a, deciding!.approve, note)}
    />
  );
}

/**
 * Approvals (A-15), with the shop, payment, account and dates in front of whoever decides: the super
 * admin everything, an admin small refunds, managers and above a lost phone number.
 */
export function ApprovalsView({
  approvals,
  state,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
  status,
  onStatus,
  search,
  role,
  onDecide,
}: {
  approvals: Approval[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  status: Approval['status'];
  onStatus: (s: Approval['status']) => void;
  search: ListSearch;
  role: AdminRole;
  onDecide: Decide;
}) {
  const router = useRouter();
  const [deciding, setDeciding] = useState<{ a: Approval; approve: boolean } | null>(null);
  const none = nothingFound(search, status === 'pending' ? 'Nothing is waiting' : 'Nothing here', `Only “${STATE[status].label}” was searched. Look under the other tabs too.`);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Approvals"
        subtitle={SUBTITLE[role]}
        below={
          <TabsWithSearch
            tabs={<TabsBar label="Status" value={status} onChange={onStatus} items={(['pending', 'approved', 'rejected'] as const).map((value) => ({ value, label: STATE[value].label }))} />}
            search={
              <ListSearchBox
                search={search}
                label="Search approvals"
                placeholder="Shop, person, post or payment ID"
                heading="Open a request"
                rows={approvals}
                item={(a) => ({ key: a.id, label: aboutOf(a), sub: `${titleOf(a)} · ${a.reason}`, icon: <IconTile icon={ICON[a.type]} className="size-8 rounded-[10px]" /> })}
                onPick={(a) => router.push(`/approvals/${a.key}`)}
              />
            }
          />
        }
      />
      <SearchNote search={search} />
      {state === 'loading' ? (
        <ContentLoading />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : approvals.length === 0 ? (
        <Card>
          <EmptyState icon={<BadgeCheck className="size-6" />} title={none.title} body={none.body} />
        </Card>
      ) : (
        <CardGrid>
          {approvals.map((a) => (
            <ApprovalCard key={a.id} a={a} linked role={role} onDecide={(approve) => setDeciding({ a, approve })} />
          ))}
        </CardGrid>
      )}
      <LoadMore hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore} />
      <DecideDialog deciding={deciding} onClose={() => setDeciding(null)} onDecide={onDecide} />
    </div>
  );
}

/** One request, opened from an alert: waiting or already decided. */
export function ApprovalView({ approval, role, onDecide }: { approval: Approval; role: AdminRole; onDecide: Decide }) {
  const [deciding, setDeciding] = useState<{ a: Approval; approve: boolean } | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Request" subtitle={whoOf(approval)} back={{ href: '/approvals', label: 'Back to approvals' }} />
      <div className="max-w-3xl">
        <ApprovalCard a={approval} role={role} onDecide={(approve) => setDeciding({ a: approval, approve })} />
      </div>
      <DecideDialog deciding={deciding} onClose={() => setDeciding(null)} onDecide={onDecide} />
    </div>
  );
}
