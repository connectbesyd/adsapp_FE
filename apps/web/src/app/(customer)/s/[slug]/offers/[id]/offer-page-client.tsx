'use client';

import { type OfferPage } from '@adsapp/shared';
import { useEffect, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { OfferView } from '@/features/offer-page/offer-view';
import { ReportSheet } from '@/features/report/report-sheet';
import { track } from '@/lib/track';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useClaimCoupon } from '@/queries/actions';
import { useOfferPage } from '@/queries/browse';

export function OfferPageClient({ initial }: { initial: OfferPage }) {
  const { data } = useOfferPage(initial.id, initial);
  const offer = data ?? initial;
  const { claim, claimingId } = useClaimCoupon();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);

  useEffect(() => track('offer_view', initial.shop.id, initial.id), [initial.id, initial.shop.id]);

  return (
    <>
      <OfferView
        offer={offer}
        claiming={!!offer.coupon && claimingId === offer.coupon.id}
        onGetCoupon={() => offer.coupon && claim({ couponId: offer.coupon.id, offerId: offer.id, shopId: offer.shop.id })}
        onReport={() => requireLogin(() => setReporting(true), 'Log in to report an offer.')}
      />
      <ReportSheet open={reporting} onClose={() => setReporting(false)} target={{ type: 'offer', id: offer.id, name: 'this offer' }} onSubmit={sendReport} uploadPhoto={uploadReportPhoto} />
    </>
  );
}
