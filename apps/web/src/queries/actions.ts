'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type FollowState, followStateSchema, type WalletCoupon, walletCouponSchema } from '@adsapp/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLoginGate } from '@/features/auth/login-gate';
import { userApi } from '@/lib/api';
import { track } from '@/lib/track';

/**
 * Get coupon (U-14): login at the moment of value, then the server decides
 * (one per person, sold out, expired, own shop).
 */
export function useClaimCoupon() {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const router = useRouter();
  const [claimingId, setClaimingId] = useState<string | null>(null);

  function claim(c: { couponId: string; offerId: string; shopId: string }) {
    track('coupon_click', c.shopId, c.offerId);
    requireLogin(() => {
      setClaimingId(c.couponId);
      userApi
        .post<WalletCoupon>(`/coupons/${c.couponId}/claim`, {}, { schema: walletCouponSchema })
        .then((w) => {
          toast.success(`Coupon ${w.code} is in your wallet`, { action: { label: 'Open wallet', onClick: () => router.push('/wallet') } });
        })
        .catch((e: unknown) => {
          if (isApiError(e, 'ALREADY_CLAIMED')) {
            toast.info(errorMessage(e), { action: { label: 'Open wallet', onClick: () => router.push('/wallet') } });
          } else toast.error(errorMessage(e));
        })
        .finally(() => {
          setClaimingId(null);
          void qc.invalidateQueries({ queryKey: ['shop'] });
          void qc.invalidateQueries({ queryKey: ['offer'] });
          void qc.invalidateQueries({ queryKey: ['wallet'] });
          void qc.invalidateQueries({ queryKey: ['feed'] });
        });
    }, 'Log in to get this coupon. It goes into your wallet.');
  }

  return { claim, claimingId };
}

/** Follow / unfollow (U-12). The follower count comes back from the server. */
export function useFollow() {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  function toggle(shopId: string, following: boolean, onDone?: (s: FollowState) => void) {
    requireLogin(() => {
      setBusyId(shopId);
      const req = following
        ? userApi.delete<FollowState>(`/shops/${shopId}/follow`, { schema: followStateSchema })
        : userApi.post<FollowState>(`/shops/${shopId}/follow`, {}, { schema: followStateSchema });
      req
        .then((s) => {
          onDone?.(s);
          if (s.following) toast.success("Following — you'll hear about new offers");
        })
        .catch((e: unknown) => toast.error(errorMessage(e)))
        .finally(() => {
          setBusyId(null);
          void qc.invalidateQueries({ queryKey: ['shop'] });
          void qc.invalidateQueries({ queryKey: ['following'] });
        });
    }, 'Log in to follow shops and hear about their offers.');
  }

  return { toggle, busyId };
}
