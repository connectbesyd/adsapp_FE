'use client';

import { OfferEditor } from '@/features/offers/offer-editor';

/** A coupon without an offer post: no photos, the app designs the coupon card. */
export default function NewCouponPage() {
  return <OfferEditor offer={null} kind="coupon" />;
}
