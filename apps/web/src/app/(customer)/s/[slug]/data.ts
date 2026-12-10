import { isApiError } from '@adsapp/api';
import { type OfferPage, type PublicShop } from '@adsapp/shared';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { serverApi } from '@/lib/api';

/** Public, token-free fetches for server rendering; cached 60 s like the API's feed. */
const opts = { auth: false, init: { next: { revalidate: 60 } } } as const;

export const getShop = cache(async (slug: string): Promise<PublicShop> => {
  try {
    return await serverApi.get<PublicShop>(`/browse/shops/${encodeURIComponent(slug)}`, opts);
  } catch (e) {
    if (isApiError(e, 'NOT_FOUND') || isApiError(e, 'BAD_REQUEST')) notFound();
    throw e;
  }
});

export const getOffer = cache(async (id: string): Promise<OfferPage> => {
  try {
    return await serverApi.get<OfferPage>(`/browse/offers/${encodeURIComponent(id)}`, opts);
  } catch (e) {
    if (isApiError(e, 'NOT_FOUND') || isApiError(e, 'BAD_REQUEST')) notFound();
    throw e;
  }
});
