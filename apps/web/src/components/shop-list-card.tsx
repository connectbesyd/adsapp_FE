import { type ShopCard, imageSrcSet } from '@adsapp/shared';
import { Avatar, Card, cn } from '@adsapp/ui';
import { ChevronRight, Tag } from 'lucide-react';
import Link from 'next/link';
import { distance, hoursChange, plural } from '@/lib/format';
import { PremiumBadge } from './premium-badge';

/**
 * A shop in the list (U-06), to the owner's picture for Order online and Book a token (30 Dec
 * 2026): square logo, name with a crown for Premium shops, category · distance, "Open · Closes
 * 10 PM", a chevron; then under a line its live offers and coupons and its followers on the left,
 * and one small button on the right. The whole card opens the shop (a stretched link on the name);
 * the button is its own link: "Book a token" (`action="book"`), or "Order online" (the shop's
 * items) when the list is filtered to Order online (`action="order"`). No button when the shop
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
      ? shop.delivers && { href: `${href}?tab=items`, label: 'Order online' }
      : shop.takesAppointments && { href: `${href}/book`, label: 'Book a token' };
  const hours = hoursNote(shop, action);

  return (
    <Card className="hover:bg-subtle relative flex flex-col p-4 sm:px-5">
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        <Avatar
          src={shop.logo?.sizes.sm}
          srcSet={imageSrcSet(shop.logo)}
          name={shop.name}
          size="lg"
          className={cn('size-16 rounded-2xl text-xl', shop.logo ? 'bg-surface' : 'ring-0')}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href={href}
              className="text-ink line-clamp-1 text-[17px] leading-6 font-bold break-all after:absolute after:inset-0 after:rounded-[inherit]"
            >
              {shop.name}
            </Link>
            {shop.premium && <PremiumBadge iconOnly />}
          </div>
          <p className="text-muted line-clamp-1 text-sm break-words">
            {shop.category?.name ?? 'Shop'} · {distance(distanceM ?? shop.distanceM)}
          </p>
          <p className="text-muted text-sm">
            <span className={cn('font-semibold', shop.isOpenNow ? 'text-success' : 'text-danger')}>
              {shop.isOpenNow ? 'Open' : 'Closed'}
            </span>
            {hours && ` · ${hours}`}
          </p>
        </div>
        <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />
      </div>

      <div className="border-line/60 mt-4 flex min-h-11 items-center justify-between gap-3 border-t pt-3">
        <div className="flex min-w-0 flex-col gap-0.5 text-sm">
          {deals && (
            <p className="text-accent-ink flex items-center gap-2 font-medium">
              <Tag className="size-4 shrink-0" aria-hidden />
              {deals}
            </p>
          )}
          <p className="text-muted">
            {plural(shop.followerCount, 'follower')}
            {/* Order online lists only shops that deliver, so it isn't said there. */}
            {shop.delivers && action !== 'order' && ' · Delivers'}
          </p>
        </div>
        {button && (
          <Link
            href={button.href}
            className="rounded-control bg-primary hover:bg-primary-hover relative z-10 inline-flex h-11 shrink-0 items-center justify-center px-5 text-[15px] font-semibold text-white transition-colors"
          >
            {button.label}
          </Link>
        )}
      </div>
    </Card>
  );
}

/** After "Open" or "Closed": when that changes, or "book ahead" while a closed shop still gives tokens. */
function hoursNote(shop: ShopCard, action: 'book' | 'order'): string | null {
  if (!shop.isOpenNow && shop.takesAppointments && action === 'book') return 'book ahead';
  // Null = it never changes; missing = a list cached before the API sent it.
  if (shop.hoursChangeAt === null) return shop.isOpenNow ? '24 hours' : null;
  if (!shop.hoursChangeAt) return null;
  return `${shop.isOpenNow ? 'Closes' : 'Opens'} ${hoursChange(shop.hoursChangeAt)}`;
}
