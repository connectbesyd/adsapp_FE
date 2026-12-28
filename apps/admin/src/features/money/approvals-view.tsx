'use client';

import { type AdminRole, type Approval } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState } from '@adsapp/ui';
import Link from 'next/link';
import { useState } from 'react';
import { TabsBar } from '@/components/filters';
import { type AppIcon, BadgeCheck, CalendarPlus, CalendarX2, Flag, Receipt } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ContentLoading } from '@/components/page-state';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { CardGrid, IconTile } from '@/components/tiles';
import { dateTime, rupees } from '@/lib/format';
import { approvalChange, ApprovalFacts } from './approval-facts';

const TEXT: Record<Approval['type'], string> = { refund: 'Refund', remove_content: 'Remove content', extend_subscription: 'Extend subscription', cancel_subscription: 'Cancel subscription' };
const ICON: Record<Approval['type'], AppIcon> = { refund: Receipt, remove_content: Flag, extend_subscription: CalendarPlus, cancel_subscription: CalendarX2 };
const STATE: Record<Approval['status'], { label: string; tone: 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export type Decide = (a: Approval, approve: boolean, note: string) => Promise<void>;

/** Said again in the dialog, so nobody approves the wrong card. */
function decisionEffect(a: Approval, approve: boolean): string | undefined {
  if (approve) {
    const change = approvalChange(a);
    const who = a.target?.shop?.name ?? a.target?.poster?.name;
    return change ? `${who ? `${who}: ` : ''}${change}. It happens now.` : 'It happens now (a refund goes to Razorpay).';
  }
  // An owner's own refund request comes from cancel-and-refund, which already ended the package.
  return a.type === 'refund' && a.requestedBy.role === 'owner'
    ? 'The owner cancelled within 48 hours and was promised this refund. Rejecting gives the package back until the end of the paid month and tells the owner.'
    : undefined;
}

function ApprovalCard({ a, canDecide, linked, onDecide }: { a: Approval; canDecide: boolean; /** In the list the title opens the request's own page. */ linked?: boolean; onDecide: (approve: boolean) => void }) {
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
                {TEXT[a.type]}
              </Link>
            ) : (
              TEXT[a.type]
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
      {canDecide && a.status === 'pending' && (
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

/** Approvals (A-15): the super admin decides, with the shop, payment and dates in front of them; others see their own requests. */
export function ApprovalsView({
  approvals,
  state,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
  status,
  onStatus,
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
  role: AdminRole;
  onDecide: Decide;
}) {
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
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : approvals.length === 0 ? (
        <Card>
          <EmptyState icon={<BadgeCheck className="size-6" />} title={status === 'pending' ? 'Nothing is waiting' : 'Nothing here'} />
        </Card>
      ) : (
        <CardGrid>
          {approvals.map((a) => (
            <ApprovalCard key={a.id} a={a} linked canDecide={role === 'super_admin'} onDecide={(approve) => setDeciding({ a, approve })} />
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
      <PageHeader title="Request" subtitle={approval.target?.shop?.name ?? approval.target?.poster?.name ?? undefined} back={{ href: '/approvals', label: 'Back to approvals' }} />
      <div className="max-w-3xl">
        <ApprovalCard a={approval} canDecide={role === 'super_admin'} onDecide={(approve) => setDeciding({ a: approval, approve })} />
      </div>
      <DecideDialog deciding={deciding} onClose={() => setDeciding(null)} onDecide={onDecide} />
    </div>
  );
}
