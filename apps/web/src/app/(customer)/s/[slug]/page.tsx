import { type Metadata } from 'next';
import { getShop } from './data';
import { ShopPageClient } from './shop-page-client';

/** Public shop page (U-08), server-rendered so shared links preview (U-19). */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await getShop((await params).slug);
  const image = shop.bannerImage ?? shop.signboardPhoto ?? shop.logo;
  const description = shop.description ?? `${shop.category?.name ?? 'Shop'} in ${shop.place ? `${shop.place.name}, ${shop.place.district}` : 'your area'} on Adsapp. ${shop.offers.length} live offers.`;
  return {
    title: shop.name,
    description,
    openGraph: { title: shop.name, description, images: image ? [image.sizes.lg] : undefined, type: 'website' },
  };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await getShop((await params).slug);
  return <ShopPageClient initial={shop} />;
}
