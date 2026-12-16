import { type ShopCard } from '@adsapp/shared';
import { Avatar, Badge, Card, Img } from '@adsapp/ui';
import { Bike, CalendarClock, MapPin, ShoppingBag, TicketPercent, Users } from 'lucide-react';
import Link from 'next/link';
import { distance, plural } from '@/lib/format';

/**
 * A shop in the list (U-06): photo, name, category, distance, open now, live
 * deals, and whether it delivers or takes token bookings. The whole card opens
 * the shop (a stretched link on the name). The button is its own link: "Book a token", or
 * "Order online" (the shop's items, to add to the cart) when the list is filtered to home
 * delivery (`action="order"`, 17 Dec 2026).
 */
const BUTTON =
  'rounded-control bg-primary relative z-10 mt-1.5 inline-flex h-10 w-fit items-center gap-1.5 px-3.5 text-sm font-semibold text-white pointer-coarse:h-11';

export function ShopListCard({
  shop,
  distanceM,
  action = 'book',
}: {
  shop: ShopCard;
  distanceM?: number;
  action?: 'book' | 'order';
}) {
  return (
    <Card className="hover:bg-subtle relative flex gap-3.5 p-3.5 sm:p-4">
      <div className="relative shrink-0">
        {shop.signboardPhoto ? (
          <Img
            src={shop.signboardPhoto.sizes.sm}
            alt=""
            className="aspect-[4/3] w-28 rounded-[8px] object-cover sm:w-36"
            loading="lazy"
          />
        ) : (
          <span className="bg-primary-soft flex aspect-[4/3] w-28 items-center justify-center rounded-[8px] sm:w-36" />
        )}
        <Avatar
          src={shop.logo?.sizes.sm}
          name={shop.name}
          size="sm"
          className="border-surface absolute -bottom-2 -left-2 border-2"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={`/s/${shop.slug}`}
          className="line-clamp-2 text-base font-semibold break-words after:absolute after:inset-0 after:rounded-[inherit]"
        >
          {shop.name}
        </Link>
        <p className="text-muted flex flex-wrap items-center gap-x-2 text-xs">
          <span>{shop.category?.name ?? 'Shop'}</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {distance(distanceM ?? shop.distanceM)}
          </span>
          <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>
            {shop.isOpenNow ? 'Open now' : 'Closed'}
          </span>
        </p>
        {shop.addressLine && (
          <p className="text-muted line-clamp-2 text-xs break-words">{shop.addressLine}</p>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {shop.liveOffers > 0 && <Badge tone="primary">{plural(shop.liveOffers, 'offer')}</Badge>}
          {shop.liveCoupons > 0 && (
            <Badge tone="accent">
              <TicketPercent className="size-3" aria-hidden /> {plural(shop.liveCoupons, 'coupon')}
            </Badge>
          )}
          {shop.delivers && (
            <Badge tone="success">
              <Bike className="size-3" aria-hidden /> Delivers
            </Badge>
          )}
          <Badge tone="neutral">
            <Users className="size-3" aria-hidden /> {shop.followerCount.toLocaleString('en-IN')}
          </Badge>
        </div>
        {action === 'order'
          ? shop.delivers && (
              <Link href={`/s/${shop.slug}?tab=items`} className={BUTTON}>
                <ShoppingBag className="size-4" aria-hidden />
                Order online
              </Link>
            )
          : shop.takesAppointments && (
              <Link href={`/s/${shop.slug}/book`} className={BUTTON}>
                <CalendarClock className="size-4" aria-hidden />
                Book a token
              </Link>
            )}
      </div>
    </Card>
  );
}
