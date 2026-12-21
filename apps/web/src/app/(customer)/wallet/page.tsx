'use client';

import { type ClaimStatus } from '@adsapp/shared';
import { useState } from 'react';
import { RequireUser, stateOf } from '@/components/require-user';
import { WalletView } from '@/features/wallet/wallet-view';
import { useWallet } from '@/queries/account';

/** Coupon wallet (U-15): GET /me/coupons?status=. */
export default function WalletPage() {
  return (
    <RequireUser what="your coupons" title="Coupon wallet">
      <Wallet />
    </RequireUser>
  );
}

function Wallet() {
  const [status, setStatus] = useState<ClaimStatus>('active');
  const wallet = useWallet(status);
  return <WalletView status={status} onStatusChange={setStatus} coupons={wallet.data?.coupons ?? []} state={stateOf(wallet)} onRetry={() => void wallet.refetch()} />;
}
