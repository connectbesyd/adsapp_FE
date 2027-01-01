'use client';

import {
  isOpenAt,
  type ItemExtra,
  type ItemVariant,
  ORDER_LIMITS,
  type PublicItem,
  type PublicOffer,
  type PublicShop,
} from '@adsapp/shared';
import { Button, Card, cn, ConfirmDialog, EmptyState, Tabs } from '@adsapp/ui';
import { Bike, ShoppingBag, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { OfferCard } from '@/components/offer-card';
import { type CartLine, cartCount, cartStore, cartSubtotal, lineKey, useCart } from '@/lib/cart';
import { haversine, plural, rupees } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useNowMinute } from '@/lib/use-now';
import { FULL_WIDTH_ON_PHONE, POST_LIST } from '@/components/feed-post';
import { AddressCard } from './address-card';
import { HoursCard } from './hours-card';
import { priceNow } from './item-sheet';
import { ItemsSection, shopItemDomId } from './items-section';
import { ShopExtras } from './shop-extras';
import { NearbyShops } from './nearby-shops';
import { ShopHero } from './shop-hero';
import { ShopPhotos } from './shop-photos';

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
  /** Waiting for "Start a new cart?". */
  const [pending, setPending] = useState<CartLine[] | null>(null);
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

  function addToCart(lines: CartLine[], replace = false) {
    if (!replace && !cartStore.canAdd(shop.id)) return setPending(lines);
    if (!cartStore.add(ref, lines, replace))
      toast.error(`A cart holds ${ORDER_LIMITS.MAX_LINES} different items at most.`);
  }

  function openItems() {
    setTab('items');
    sectionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        onOrder={canOrder ? openItems : undefined}
      />

      {shop.delivery && (
        <Card
          className={cn(
            'flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-[18px]',
            FULL_WIDTH_ON_PHONE,
          )}
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
              <Bike className="size-5" aria-hidden />
            </span>
            <div className="flex flex-col gap-0.5 text-sm">
              <p className="font-semibold">
                Order online{' '}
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
          </div>
          {/* Also while it isn't delivering: people can look and fill the cart (owner, 30 Dec 2026). */}
          <Button
            className="shrink-0"
            leftIcon={<ShoppingBag className="size-4" aria-hidden />}
            onClick={openItems}
          >
            Order
          </Button>
        </Card>
      )}

      <ShopExtras shop={shop} />

      <div ref={sectionsRef} className={cn('scroll-mt-2 md:scroll-mt-20', POST_LIST)}>
        <Card className={FULL_WIDTH_ON_PHONE}>
          <div className="px-4 py-3 sm:px-[18px]">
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
          </div>
          {!listsOffers && (
            <div className="px-4 pt-1 pb-4 sm:px-[18px] sm:pb-[18px]">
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
                  onAdd={(i, size, n, extras) => addToCart(cartLines(i, size, n, extras))}
                  freeDeliveryAbove={shop.delivery?.fee ? shop.delivery.freeDeliveryAbove : null}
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
          if (pending) addToCart(pending, true);
          setPending(null);
        }}
      />
    </div>
  );
}

/** The item, then its extras: lines of their own, as many of each as of the item. */
function cartLines(
  item: PublicItem,
  size: ItemVariant | null,
  quantity: number,
  extras: ItemExtra[],
): CartLine[] {
  return [
    {
      itemId: item.id,
      variantId: size?.id ?? null,
      variantLabel: size?.label ?? null,
      name: item.name,
      price: priceNow(size ?? item),
      photoUrl: item.photo?.sizes.sm ?? null,
      quantity,
    },
    ...extras.map((e) => ({
      itemId: e.itemId,
      variantId: e.variantId,
      variantLabel: e.variantLabel,
      name: e.name,
      price: e.price,
      photoUrl: e.photoUrl,
      quantity,
    })),
  ];
}

/** "12 items", "50+ items" while there are more pages to load, "Items" before any is listed. */
function itemsLabel(count: number, hasMore: boolean): string {
  if (count === 0) return 'Items';
  return hasMore ? `${count}+ items` : plural(count, 'item');
}

function AboutSection({ shop }: { shop: PublicShop }) {
  return (
    <div className="flex flex-col gap-6">
      {/* One photo is already the cover at the top. */}
      {shop.photos.length > 1 && (
        <ShopPhotos photos={shop.photos} shopName={shop.name} />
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
