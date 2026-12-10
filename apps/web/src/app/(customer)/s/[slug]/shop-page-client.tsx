'use client';

import { type PublicShop } from '@adsapp/shared';
import { useEffect, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { ShopView } from '@/features/shop-page/shop-view';
import { track } from '@/lib/track';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useClaimCoupon, useFollow } from '@/queries/actions';
import { usePublicShop } from '@/queries/browse';

export function ShopPageClient({ initial }: { initial: PublicShop }) {
  const { data } = usePublicShop(initial.slug, initial);
  const shop = data ?? initial;
  const { toggle, busyId } = useFollow();
  const { claim, claimingId } = useClaimCoupon();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);

  useEffect(() => track('visit', initial.id), [initial.id]);

  return (
    <>
      <ShopView
        shop={shop}
        following={!!shop.isFollowing}
        followBusy={busyId === shop.id}
        onFollow={() => toggle(shop.id, !!shop.isFollowing)}
        onReport={() => requireLogin(() => setReporting(true), 'Log in to report a shop.')}
        onGetCoupon={(o) => o.coupon && claim({ couponId: o.coupon.id, offerId: o.id, shopId: shop.id })}
        claimingId={claimingId}
        onItemTap={(i) => track('item_click', shop.id, i.id)}
      />
      <ReportSheet
        open={reporting}
        onClose={() => setReporting(false)}
        target={{ type: 'shop', id: shop.id, name: shop.name }}
        onSubmit={sendReport}
        uploadPhoto={uploadReportPhoto}
      />
    </>
  );
}
