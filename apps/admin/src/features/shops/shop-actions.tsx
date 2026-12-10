'use client';

import { type AdminRole, type ShopStatus } from '@adsapp/shared';
import { Button } from '@adsapp/ui';
import { useState } from 'react';
import { ReasonDialog } from '@/components/reason-dialog';

export type ShopMove = 'pause' | 'suspend' | 'restore';

/** Managers and above (PRD §3). Support sees no buttons; the API refuses them too. */
export const canModerate = (role: AdminRole) => role !== 'support';

/** Pause, suspend or restore a shop with a reason (A-04); the owner is told. */
export function ShopActions({
  role,
  status,
  shopName,
  onMove,
  size = 'sm',
}: {
  role: AdminRole;
  status: ShopStatus;
  shopName: string;
  onMove: (move: ShopMove, reason: string) => Promise<void>;
  size?: 'sm' | 'md';
}) {
  const [move, setMove] = useState<ShopMove | null>(null);
  if (!canModerate(role)) return null;
  const blocked = status === 'paused' || status === 'suspended';

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {!blocked && (
          <>
            <Button size={size} variant="outline" onClick={() => setMove('pause')}>
              Pause
            </Button>
            <Button size={size} variant="danger-soft" onClick={() => setMove('suspend')}>
              Suspend
            </Button>
          </>
        )}
        {blocked && (
          <Button size={size} onClick={() => setMove('restore')}>
            Restore
          </Button>
        )}
      </div>
      <ReasonDialog
        open={move !== null}
        onClose={() => setMove(null)}
        title={
          move === 'pause'
            ? `Pause ${shopName}?`
            : move === 'suspend'
              ? `Suspend ${shopName}?`
              : `Restore ${shopName}?`
        }
        body={
          move === 'restore'
            ? 'The shop goes live again and the owner is told.'
            : 'Customers stop seeing the shop. The owner is told the reason by email and in the app.'
        }
        confirmLabel={
          move === 'pause' ? 'Pause shop' : move === 'suspend' ? 'Suspend shop' : 'Restore shop'
        }
        tone={move === 'restore' ? 'primary' : 'danger'}
        required={move !== 'restore'}
        onConfirm={(reason) => onMove(move!, reason)}
      />
    </>
  );
}
