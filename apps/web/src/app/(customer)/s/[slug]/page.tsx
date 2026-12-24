import { isShopId } from '@adsapp/shared';
import { type Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getShop } from './data';
import { ShopPageBody, ShopPageClient } from './shop-page-client';

/** None built ahead; each is rendered on its first visit, then kept (60 s) like a static page. */
export const generateStaticParams = () => [];

/** Public shop page (U-08), server-rendered so shared links preview (U-19). */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await getShop((await params).slug);
  const description = shop.description ?? `${shop.category?.name ?? 'Shop'} in ${shop.place ? `${shop.place.name}, ${shop.place.district}` : 'your area'} on Adsapp. ${shop.offers.length} live offers.`;
  return {
    title: shop.name,
    description,
    // The picture is the shop card drawn by opengraph-image.tsx (22 Dec 2026).
    openGraph: { title: shop.name, description, type: 'website' },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const key = (await params).slug;
  const shop = await getShop(key);
  // A shop's QR code holds its id (/s/<shop id>): move on to the one page per shop.
  if (isShopId(key)) redirect(`/s/${shop.slug}`);
  // ?tab= and ?item= are only known in the browser, so the kept page is the shop without them.
  return (
    <Suspense fallback={<ShopPageBody initial={shop} tabParam={null} itemParam={null} />}>
      <ShopPageClient initial={shop} />
    </Suspense>
  );
}
