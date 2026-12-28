'use client';

import { type AdminRole, type ShopStatus } from '@adsapp/shared';
import { Button } from '@adsapp/ui';
import { useState } from 'react';
import { ReasonDialog } from '@/components/reason-dialog';

export type ShopMove = 'approve' | 'pause' | 'suspend' | 'restore';

/** Managers and above (PRD §3). Support sees no buttons; the API refuses them too. */
export const canModerate = (role: AdminRole) => role !== 'support';

const HIDES = 'Customers stop seeing the shop. The owner is told the reason by email and in the app.';

/** What each dialog says. A reason is needed only where the owner reads it. */
const MOVES: Record<ShopMove, { label: string; body: string; danger: boolean }> = {
  approve: {
    label: 'Approve',
    body: 'The shop goes live now instead of waiting the full hour, and the owner is told. Your note is only for the team’s activity log.',
    danger: false,
  },
  pause: { label: 'Pause', body: HIDES, danger: true },
  suspend: { label: 'Suspend', body: HIDES, danger: true },
  restore: { label: 'Restore', body: 'The shop goes live again and the owner is told.', danger: false },
};

/**
 * Approve a shop that waits to go live, or pause, suspend or restore it with a
 * reason (A-04); the owner is told. Unapproved shops go live by themselves.
 */
export function ShopActions({
  role,
  status,
  shopName,
  onMove,
}: {
  role: AdminRole;
  status: ShopStatus;
  shopName: string;
  onMove: (move: ShopMove, reason: string) => Promise<void>;
}) {
  const [move, setMove] = useState<ShopMove | null>(null);
  if (!canModerate(role)) return null;
  const blocked = status === 'paused' || status === 'suspended';
  const shown = MOVES[move ?? 'restore'];

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {status === 'going_live' && (
          <Button size="sm" onClick={() => setMove('approve')}>
            Approve
          </Button>
        )}
        {!blocked && (
          <>
            <Button size="sm" variant="outline" onClick={() => setMove('pause')}>
              Pause
            </Button>
            <Button size="sm" variant="danger-soft" onClick={() => setMove('suspend')}>
              Suspend
            </Button>
          </>
        )}
        {blocked && (
          <Button size="sm" onClick={() => setMove('restore')}>
            Restore
          </Button>
        )}
      </div>
      <ReasonDialog
        open={move !== null}
        onClose={() => setMove(null)}
        title={`${shown.label} ${shopName}?`}
        body={shown.body}
        confirmLabel={`${shown.label} shop`}
        tone={shown.danger ? 'danger' : 'primary'}
        required={shown.danger}
        onConfirm={(reason) => onMove(move!, reason)}
      />
    </>
  );
}
