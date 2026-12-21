import { type ShopCard, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Card, cn } from '@adsapp/ui';
import { CalendarDays, ChevronRight, ShoppingBag, Ticket } from 'lucide-react';
import Link from 'next/link';
import { distance, plural } from '@/lib/format';
import { PremiumBadge } from './premium-badge';

/**
 * A shop in the list (U-06), to the owner's design (21 Dec 2026): round logo, name with a
 * crown for Premium shops, category · distance · address, open or closed, followers, live
 * deals and "Delivers". On phones the deals sit on their own row and the two buttons share
 * the bottom row; from `sm` it is one row with the buttons stacked on the right.
 * The whole card opens the shop (a stretched link on the name); the buttons are their own
 * links: "Book a token", or "Order online" (the shop's items) when the list is filtered to
 * home delivery (`action="order"`, 17 Dec 2026), then "View shop".
 */
const BUTTON =
  'rounded-control relative z-10 inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-none';
const OUTLINE = 'border-primary bg-surface text-primary-ink hover:bg-primary-soft border';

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
  const chips =
    deals || shop.delivers ? (
      <>
        {deals && (
          <Badge tone="primary">
            <Ticket className="size-3.5" aria-hidden /> {deals}
          </Badge>
        )}
        {shop.delivers && <Badge tone="success">Delivers</Badge>}
      </>
    ) : null;
  const second =
    action === 'order'
      ? shop.delivers && (
          <Link href={`${href}?tab=items`} className={cn(BUTTON, OUTLINE)}>
            <ShoppingBag className="size-4" aria-hidden />
            Order online
          </Link>
        )
      : shop.takesAppointments && (
          <Link href={`${href}/book`} className={cn(BUTTON, OUTLINE)}>
            <CalendarDays className="size-4" aria-hidden />
            Book a token
          </Link>
        );

  return (
    <Card className="hover:bg-subtle relative flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-5">
        <Avatar
          src={shop.logo?.sizes.sm}
          srcSet={imageSrcSet(shop.logo)}
          name={shop.name}
          size="lg"
          className="border-line size-16 border text-xl sm:size-20 sm:text-2xl"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href={href}
              className="text-ink line-clamp-1 text-base font-semibold break-all after:absolute after:inset-0 after:rounded-[inherit] sm:text-lg"
            >
              {shop.name}
            </Link>
            {shop.premium && <PremiumBadge iconOnly />}
          </div>
          <p className="text-muted line-clamp-1 text-sm break-words">
            {shop.category?.name ?? 'Shop'} · {distance(distanceM ?? shop.distanceM)}
            {shop.addressLine && <span className="hidden sm:inline"> · {shop.addressLine}</span>}
          </p>
          {shop.addressLine && (
            <p className="text-muted line-clamp-1 text-sm break-words sm:hidden">
              {shop.addressLine}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm sm:mt-1">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 font-medium',
                shop.isOpenNow ? 'text-success' : 'text-danger',
              )}
            >
              <span className="size-2 rounded-full bg-current" aria-hidden />
              {shop.isOpenNow ? 'Open now' : 'Closed'}
            </span>
            {chips && <span className="hidden flex-wrap gap-2 sm:flex">{chips}</span>}
            <span className="text-muted">{plural(shop.followerCount, 'follower')}</span>
          </div>
        </div>
      </div>
      {chips && <div className="flex flex-wrap gap-2 sm:hidden">{chips}</div>}
      <div className="flex gap-3 sm:w-48 sm:shrink-0 sm:flex-col">
        {second}
        <Link href={href} className={cn(BUTTON, 'bg-primary hover:bg-primary-hover text-white')}>
          View shop
          <ChevronRight className="hidden size-4 sm:block" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}
