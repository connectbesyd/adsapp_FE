import { type ShopCard, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Card, cn } from '@adsapp/ui';
import { ChevronRight } from 'lucide-react';
import { CalendarDays, ShoppingBag } from '@/components/solid-icons';
import Link from 'next/link';
import { distance, plural } from '@/lib/format';
import { PremiumBadge } from './premium-badge';

/**
 * A shop in the list (U-06), to the owner's "Book a token" design (21 Dec 2026): square logo,
 * name with a crown for Premium shops, category · distance, open or closed ("Closed now · book
 * ahead" when tokens can still be booked), a chevron; then live deals, "Delivers" and followers;
 * then one wide button. The whole card opens the shop (a stretched link on the name); the
 * button is its own link: "Book a token" (`action="book"`), or "Order online" (the shop's items)
 * when the list is filtered to home delivery (`action="order"`). No button when the shop
 * doesn't do that.
 */
export function ShopListCard({
  shop,
  distanceM,
  action = 'book',
}: {
  shop: ShopCard;
  distanceM?: number;
  action?: 'book' | 'order';
}) {
  const href = `/s/${shop.slug}`;
  const deals = [
    shop.liveOffers > 0 && plural(shop.liveOffers, 'offer'),
    shop.liveCoupons > 0 && plural(shop.liveCoupons, 'coupon'),
  ]
    .filter(Boolean)
    .join(' · ');
  const button =
    action === 'order'
      ? shop.delivers && { href: `${href}?tab=items`, icon: ShoppingBag, label: 'Order online' }
      : shop.takesAppointments && {
          href: `${href}/book`,
          icon: CalendarDays,
          label: 'Book a token',
        };

  return (
    <Card className="hover:bg-subtle relative flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        <Avatar
          src={shop.logo?.sizes.sm}
          srcSet={imageSrcSet(shop.logo)}
          name={shop.name}
          size="lg"
          className="bg-surface size-16 rounded-2xl text-xl sm:size-[72px]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href={href}
              className="text-ink line-clamp-1 text-[17px] leading-6 font-semibold break-all after:absolute after:inset-0 after:rounded-[inherit]"
            >
              {shop.name}
            </Link>
            {shop.premium && (
              <PremiumBadge iconOnly />
            )}
          </div>
          <p className="text-muted line-clamp-1 text-sm break-words">
            {shop.category?.name ?? 'Shop'} · {distance(distanceM ?? shop.distanceM)}
          </p>
          <p className="text-muted flex items-center gap-1.5 text-sm">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 font-semibold',
                shop.isOpenNow ? 'text-success' : 'text-danger',
              )}
            >
              <span className="size-2 rounded-full bg-current" aria-hidden />
              {shop.isOpenNow ? 'Open now' : 'Closed now'}
            </span>
            {!shop.isOpenNow && shop.takesAppointments && action === 'book' && (
              <span>· book ahead</span>
            )}
          </p>
        </div>
        <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {deals && <Badge className="bg-accent-soft text-accent-ink">{deals}</Badge>}
        {shop.delivers && <Badge tone="success">Delivers</Badge>}
        <span className="text-muted">{plural(shop.followerCount, 'follower')}</span>
      </div>

      {button && (
        <Link
          href={button.href}
          className="rounded-control bg-primary hover:bg-primary-hover relative z-10 inline-flex h-12 items-center justify-center gap-2 px-4 text-base font-semibold text-white transition-colors"
        >
          <button.icon className="size-5" aria-hidden />
          {button.label}
        </Link>
      )}
    </Card>
  );
}
