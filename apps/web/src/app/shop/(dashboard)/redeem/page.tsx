'use client';

import { RedeemView } from '@/features/redeem/redeem-view';
import { useRecentRedemptions, useRedeem } from '@/queries/shop';

/** Redeem space (S-13): preview, then one-tap redeem. */
export default function RedeemPage() {
  const recent = useRecentRedemptions();
  const { preview, redeem } = useRedeem();
  return (
    <RedeemView
      recent={recent.data?.redemptions ?? []}
      todayCount={recent.data?.todayCount}
      onPreview={preview}
      onRedeem={redeem}
    />
  );
}
