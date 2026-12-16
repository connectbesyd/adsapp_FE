'use client';

import { errorMessage } from '@adsapp/api';
import { orderMoveNeedsReason, type OrderStatus } from '@adsapp/shared';
import { Button, type ButtonVariant, ConfirmDialog, Field, Textarea } from '@adsapp/ui';
import { useState } from 'react';

type Move = Exclude<OrderStatus, 'placed'>;

const LABELS: Record<Move, { label: string; variant: ButtonVariant }> = {
  accepted: { label: 'Accept', variant: 'primary' },
  preparing: { label: 'Preparing', variant: 'soft' },
  out_for_delivery: { label: 'Out for delivery', variant: 'primary' },
  delivered: { label: 'Delivered', variant: 'primary' },
  rejected: { label: 'Reject', variant: 'danger-soft' },
  cancelled: { label: 'Cancel', variant: 'ghost' },
};

/**
 * Buttons for the statuses the server says this order can move to
 * (`nextStatuses`). Reject and cancel ask for the reason the customer sees.
 */
export function OrderActions({
  nextStatuses,
  onMove,
  size = 'md',
}: {
  nextStatuses: OrderStatus[];
  onMove: (status: Move, reason: string | null) => Promise<void>;
  size?: 'sm' | 'md';
}) {
  const [busy, setBusy] = useState<Move | null>(null);
  const [asking, setAsking] = useState<Move | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function run(status: Move, why: string | null) {
    setBusy(status);
    setError(null);
    try {
      await onMove(status, why);
      setAsking(null);
      setReason('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const moves = nextStatuses.filter((s): s is Move => s !== 'placed');
  if (moves.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {moves.map((s) => (
          <Button
            key={s}
            size={size}
            variant={LABELS[s].variant}
            loading={busy === s && !asking}
            disabled={busy !== null}
            onClick={() => (orderMoveNeedsReason(s) ? setAsking(s) : void run(s, null))}
          >
            {LABELS[s].label}
          </Button>
        ))}
      </div>
      {error && !asking && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={asking !== null}
        onClose={() => setAsking(null)}
        title={asking === 'rejected' ? 'Reject this order?' : 'Cancel this order?'}
        body="Tell the customer why. They'll see this."
        confirmLabel={asking === 'rejected' ? 'Reject order' : 'Cancel order'}
        cancelLabel="Keep order"
        tone="danger"
        loading={busy !== null}
        onConfirm={() => {
          if (reason.trim().length < 3) {
            setError('Write a short reason (at least 3 letters).');
            return;
          }
          if (asking) void run(asking, reason.trim());
        }}
      >
        <Field label="Reason" error={asking ? (error ?? undefined) : undefined}>
          {(p) => <Textarea {...p} rows={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Out of stock in this size" />}
        </Field>
      </ConfirmDialog>
    </div>
  );
}
