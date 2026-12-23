import { type Metadata } from 'next';
import { getOffer } from '../../data';
import { OfferPageClient } from './offer-page-client';

/** None built ahead; each is rendered on its first visit, then kept (60 s) like a static page. */
export const generateStaticParams = () => [];

/** A shared offer link (U-19): server-rendered with a preview image. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const offer = await getOffer((await params).id);
  const title = `${offer.discountLabel} · ${offer.title}`;
  const description = `${offer.shop.name} on Adsapp${offer.coupon ? ' · coupon available' : ''}.`;
  return { title, description, openGraph: { title, description, images: offer.poster ? [offer.poster.sizes.lg] : undefined } };
}

export default async function OfferRoute({ params }: { params: Promise<{ id: string }> }) {
  const offer = await getOffer((await params).id);
  return <OfferPageClient initial={offer} />;
}
