'use client';

import { CANCEL_REASONS, type BillingOverview, type CancelReason } from '@adsapp/shared';
import { Presets, Sheet } from '@adsapp/ui';
import { CalendarX2 } from '@/components/solid-icons';
import { useState } from 'react';
import { date } from '@/lib/format';

const REASON_LABELS: Record<CancelReason, string> = {
  too_expensive: 'Too expensive',
  not_enough_customers: 'Not enough customers',
  shop_closing: 'Shop is closing',
  other_app: 'Using another app',
  other: 'Other',
};

/** "delivery orders stop and live offers pause" — only what this shop loses. */
function losses(billing: BillingOverview): string {
  const parts = [
    billing.delivery.active && 'delivery orders stop',
    billing.appointments.active && 'new bookings stop',
    'live offers pause',
  ].filter(Boolean) as string[];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '');
}

/**
 * "Cancel your plan?" (owner's design, 21 Dec 2026): bottom sheet on phones,
 * dialog on laptops, with an optional reason. The package runs to the end of
 * the paid month (after a failed renewal that is over: it ends now); nothing is
 * refunded.
 */
export function CancelPlanSheet({
  open,
  billing,
  onClose,
  onConfirm,
}: {
  open: boolean;
  billing: BillingOverview;
  onClose: () => void;
  onConfirm: (reason: CancelReason | undefined) => Promise<void>;
}) {
  const [reason, setReason] = useState<CancelReason | undefined>();
  const [busy, setBusy] = useState(false);
  // Closing without cancelling forgets the reason, so the next open starts clean.
  const close = () => {
    setReason(undefined);
    onClose();
  };

  const name = billing.plan.name;
  const sub = billing.subscription;
  const until = sub?.currentPeriodEnd;
  const lose = losses(billing);
  const body = !sub ? (
    // Only a package that hasn't started: there is nothing running to end.
    <>{billing.scheduled?.packageName ?? 'The package'} won't start, and no payment is taken for it.</>
  ) : sub.status === 'past_due' ? (
    <>
      The last payment failed, so {name} ends now: {lose}. No more payments are taken.
    </>
  ) : (
    <>
      {name} stays on until {until ? <b className="text-ink">{date(until)}</b> : 'the end of the paid month'}. After that, {lose}.
    </>
  );

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      dismissible={!busy}
      size="md"
      icon={<CalendarX2 />}
      iconClassName="bg-danger-soft text-danger"
      title="Cancel your plan?"
      description={
        <>
          {body}
          {sub && billing.scheduled && ' The package set to start later is cancelled too.'}
        </>
      }
    >
      <div className="border-line flex flex-col gap-4 border-t pt-4">
        <div role="group" aria-labelledby="cancel-reason-label" className="flex flex-col gap-2.5">
          <p id="cancel-reason-label" className="text-sm font-bold">
            Why are you cancelling? <span className="text-muted font-medium">(optional)</span>
          </p>
          <Presets
            options={CANCEL_REASONS.map((r) => ({ value: r, label: REASON_LABELS[r] }))}
            value={reason ?? null}
            // Tapping the chosen reason again clears it.
            onChange={(r) => setReason((cur) => (cur === r ? undefined : r))}
          />
        </div>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="bg-primary hover:bg-primary-hover rounded-control h-12 flex-1 font-bold text-white disabled:opacity-60"
          >
            Keep my plan
          </button>
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            aria-busy={busy || undefined}
            className="border-danger/25 text-danger hover:bg-danger-soft rounded-control h-12 flex-1 border bg-surface font-bold disabled:opacity-60"
          >
            {busy ? 'Please wait…' : 'Yes, cancel plan'}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
