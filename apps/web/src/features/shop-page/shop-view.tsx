'use client';

import {
  imageSrcSet,
  isOpenAt,
  type ItemVariant,
  type PublicItem,
  type PublicOffer,
  type PublicShop,
} from '@adsapp/shared';
import { Card, cn, ConfirmDialog, EmptyState, Img, Tabs } from '@adsapp/ui';
import { Bike, ShoppingBag, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { OfferCard } from '@/components/offer-card';
import { cartCount, cartStore, cartSubtotal, lineKey, useCart } from '@/lib/cart';
import { haversine, plural, rupees } from '@/lib/format';
import { columnImageSizes } from '@/lib/image-sizes';
import { useBrowseLocation } from '@/lib/location';
import { useNowMinute } from '@/lib/use-now';
import { FULL_WIDTH_ON_PHONE, POST_LIST } from '@/components/feed-post';
import { AddressCard } from './address-card';
import { HoursCard } from './hours-card';
import { ItemsSection, shopItemDomId } from './items-section';
import { ShopExtras } from './shop-extras';
import { NearbyShops } from './nearby-shops';
import { ShopHero } from './shop-hero';

export type Tab = 'offers' | 'items' | 'about';

export interface ShopViewProps {
  shop: PublicShop;
  following: boolean;
  followBusy: boolean;
  onFollow: () => void;
  onReport: () => void;
  onGetCoupon: (offer: PublicOffer) => void;
  claimingId: string | null;
  onItemTap?: (item: PublicItem) => void;
  /** Items loaded so far: the shop page's first 50, then later pages. */
  items: PublicItem[];
  itemsHasMore: boolean;
  loadingMoreItems: boolean;
  onLoadMoreItems: () => void;
  /** Open on this tab (`?tab=items` from "Order online" in the shop list). */
  initialTab?: Tab;
  /** Items to scroll to and highlight (`?item=`, "Order item" under an offer's photo). */
  focusItems?: string[];
}

/** Public shop page (U-08, U-09). Data comes from GET /browse/shops/:slug. */
export function ShopView(p: ShopViewProps) {
  const { shop } = p;
  // The badge moves on with the clock like the hours card, so the two agree on a page left open.
  const now = useNowMinute();
  const isOpenNow = now === null ? shop.isOpenNow : isOpenAt(shop.timings, new Date(now));
  const { location } = useBrowseLocation();
  const cart = useCart();
  const canOrder = shop.delivery !== null;
  const [tab, setTab] = useState<Tab>(
    p.initialTab ??
      (shop.offers.length ? 'offers' : p.items.length > 0 || canOrder ? 'items' : 'about'),
  );
  const [pending, setPending] = useState<{ item: PublicItem; size: ItemVariant | null } | null>(
    null,
  );
  const listsOffers = tab === 'offers' && shop.offers.length > 0;
  const sectionsRef = useRef<HTMLDivElement>(null);
  // "Order online" in the shop list opens on the items: go straight to them, not the shop's
  // top (owner, 20 Dec 2026). Events, videos and photos above load a moment later and push
  // the items down, so stay on them while the page settles, until the person scrolls.
  useEffect(() => {
    const el = sectionsRef.current;
    if (p.initialTab !== 'items' || !el) return;
    // "Order item": the item itself, once it has loaded (it may be on a later page).
    const go = () => {
      const id = p.focusItems?.find((i) => document.getElementById(shopItemDomId(i)));
      const item = id ? document.getElementById(shopItemDomId(id)) : null;
      (item ?? el).scrollIntoView({ block: item ? 'center' : 'start' });
    };
    go();
    const grows = new ResizeObserver(go);
    grows.observe(document.body);
    const stop = () => {
      grows.disconnect();
      window.clearTimeout(timer);
      for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const)
        window.removeEventListener(e, stop);
    };
    const timer = window.setTimeout(stop, 4000);
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const)
      window.addEventListener(e, stop, { passive: true });
    return stop;
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const distanceM = location && shop.location ? haversine(location, shop.location) : null;
  const ref = { shopId: shop.id, shopSlug: shop.slug, shopName: shop.name };

  function addToCart(item: PublicItem, size: ItemVariant | null, replace = false) {
    if (!replace && !cartStore.canAdd(shop.id)) {
      setPending({ item, size });
      return;
    }
    const price = size ?? item;
    cartStore.add(
      ref,
      {
        itemId: item.id,
        variantId: size?.id ?? null,
        variantLabel: size?.label ?? null,
        name: item.name,
        price: price.offerPrice ?? price.price,
        photoUrl: item.photo?.sizes.sm ?? null,
      },
      replace,
    );
  }

  const inThisCart = cart?.shopId === shop.id ? cart : null;
  const quantities = Object.fromEntries(
    (inThisCart?.lines ?? []).map((l) => [lineKey(l), l.quantity]),
  );

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <ShopHero
        shop={{ ...shop, isOpenNow }}
        distanceM={distanceM}
        following={p.following}
        followBusy={p.followBusy}
        onFollow={p.onFollow}
        onReport={p.onReport}
        onOrder={
          canOrder
            ? () => {
                setTab('items');
                sectionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            : undefined
        }
      />

      {shop.delivery && (
        <Card className={cn('flex items-start gap-3 p-4 sm:p-[18px]', FULL_WIDTH_ON_PHONE)}>
          <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
            <Bike className="size-5" aria-hidden />
          </span>
          <div className="flex flex-col gap-0.5 text-sm">
            <p className="font-semibold">
              Home delivery{' '}
              <span className={shop.delivery.deliversNow ? 'text-success' : 'text-danger'}>
                · {shop.delivery.deliversNow ? 'Delivering now' : 'Not delivering now'}
              </span>
            </p>
            <p className="text-muted">
              {[
                shop.delivery.timeMinMinutes &&
                  `${shop.delivery.timeMinMinutes}–${shop.delivery.timeMaxMinutes} min`,
                shop.delivery.fee ? `${rupees(shop.delivery.fee)} delivery` : 'Free delivery',
                shop.delivery.freeDeliveryAbove &&
                  `free above ${rupees(shop.delivery.freeDeliveryAbove)}`,
                shop.delivery.minOrderValue && `minimum ${rupees(shop.delivery.minOrderValue)}`,
                `up to ${(shop.delivery.radiusM / 1000).toFixed(0)} km`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="text-muted text-sm">Cash on delivery</p>
          </div>
        </Card>
      )}

      <ShopExtras shop={shop} />

      <div ref={sectionsRef} className={cn('scroll-mt-2 md:scroll-mt-20', POST_LIST)}>
        <Card className={FULL_WIDTH_ON_PHONE}>
          <Tabs<Tab>
            fill
            label="Shop sections"
            value={tab}
            onChange={setTab}
            items={[
              {
                value: 'offers',
                label: shop.offers.length > 0 ? plural(shop.offers.length, 'offer') : 'Offers',
              },
              // No empty "Items 0" tab for shops that neither list items nor take orders (UX P1-13).
              ...(p.items.length > 0 || canOrder
                ? [{ value: 'items' as const, label: itemsLabel(p.items.length, p.itemsHasMore) }]
                : []),
              { value: 'about', label: 'About' },
            ]}
          />
          {!listsOffers && (
            <div className="p-4 sm:p-[18px]">
              {tab === 'offers' && (
                <EmptyState
                  icon={<TicketPercent className="size-6" />}
                  title="No live offers right now"
                  body="Follow the shop to hear about its next offer."
                />
              )}
              {tab === 'items' && (
                <ItemsSection
                  items={p.items}
                  canOrder={canOrder}
                  onAdd={(i, size) => addToCart(i, size)}
                  quantities={quantities}
                  onSetQuantity={(i, size, q) =>
                    cartStore.setQuantity(lineKey({ itemId: i.id, variantId: size?.id ?? null }), q)
                  }
                  onItemTap={p.onItemTap}
                  highlight={p.focusItems}
                  hasMore={p.itemsHasMore}
                  loadingMore={p.loadingMoreItems}
                  onLoadMore={p.onLoadMoreItems}
                />
              )}
              {tab === 'about' && <AboutSection shop={shop} />}
            </div>
          )}
        </Card>
        {/* The same posts as in the home feed, one per row (owner, 27 Dec 2026). */}
        {listsOffers &&
          shop.offers.map((offer) => (
            <OfferCard
              key={offer.id}
              onShopPage
              item={{ offer, coupon: offer.coupon, shop, liked: offer.liked, saved: offer.saved }}
              onGetCoupon={() => p.onGetCoupon(offer)}
              claiming={p.claimingId !== null && p.claimingId === offer.coupon?.id}
              claimed={!!offer.coupon?.claimed}
            />
          ))}
      </div>

      {/* Above the phone's bottom nav, which grows by the home-bar inset (gesture navigation, iPhone). */}
      {inThisCart && (
        <div className="follows-bottom-bar sticky bottom-[calc(1rem+var(--bottom-bar))] z-20 transition-[bottom] duration-200 ease-out motion-reduce:transition-none md:bottom-4">
          <Link
            href="/cart"
            className="rounded-control bg-primary shadow-pop hover:bg-primary-hover flex h-14 items-center justify-between gap-3 px-5 text-white"
          >
            <span className="flex items-center gap-2 font-semibold">
              <ShoppingBag className="size-5" aria-hidden />
              {cartCount(inThisCart)} in cart · {rupees(cartSubtotal(inThisCart))}
            </span>
            <span className="font-semibold">View cart →</span>
          </Link>
        </div>
      )}

      <NearbyShops excludeId={shop.id} />

      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Start a new cart?"
        body={`Your cart has items from ${cart?.shopName ?? 'another shop'}. An order can only be from one shop.`}
        confirmLabel="Start new cart"
        onConfirm={() => {
          if (pending) addToCart(pending.item, pending.size, true);
          setPending(null);
        }}
      />
    </div>
  );
}

/** "12 items", "50+ items" while there are more pages to load, "Items" before any is listed. */
function itemsLabel(count: number, hasMore: boolean): string {
  if (count === 0) return 'Items';
  return hasMore ? `${count}+ items` : plural(count, 'item');
}

/** The shop's photos: two across on phones, three from `sm` (8 px gaps). */
const GALLERY_SIZES = columnImageSizes({ base: [2, 8], sm: [3, 8] });

function AboutSection({ shop }: { shop: PublicShop }) {
  return (
    <div className="flex flex-col gap-6">
      {/* One photo is already the cover at the top. */}
      {shop.photos.length > 1 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {shop.photos.map((ph) => (
            <Img
              key={ph.key}
              src={ph.url}
              srcSet={imageSrcSet(ph)}
              sizes={GALLERY_SIZES}
              alt=""
              className="aspect-[4/3] w-full rounded-[8px] object-cover"
              loading="lazy"
            />
          ))}
        </div>
      )}
      {shop.timings && (
        // On laptops the hours sit in the side column (ShopRail).
        <HoursCard shop={shop} className="border-line border xl:hidden" />
      )}
      {/* On laptops the side column has this card, so the address is only a line here. */}
      <AddressCard shop={shop} className="border-line border xl:hidden" />
      <section className="hidden flex-col gap-1 xl:flex">
        <h3 className="font-semibold">Address</h3>
        <p className="text-sm">
          {[shop.addressLine, shop.landmark, shop.place?.name, shop.pincode]
            .filter(Boolean)
            .join(', ')}
        </p>
        {shop.location && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${shop.location.lat},${shop.location.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-ink mt-1 font-semibold hover:underline"
          >
            Open in Google Maps
          </a>
        )}
      </section>
    </div>
  );
}
