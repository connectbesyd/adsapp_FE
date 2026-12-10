import { type ShopCard } from '@adsapp/shared';
import { Avatar, Badge, Card, Img } from '@adsapp/ui';
import { MapPin, TicketPercent, Users } from 'lucide-react';
import Link from 'next/link';
import { distance } from '@/lib/format';

/** A shop in the list (U-06): photo, name, category, distance, open now, live deals. */
export function ShopListCard({ shop, distanceM }: { shop: ShopCard; distanceM?: number }) {
  return (
    <Link href={`/s/${shop.slug}`} className="block">
      <Card className="flex gap-3.5 p-3.5 hover:bg-subtle sm:p-4">
        <div className="relative shrink-0">
          {shop.signboardPhoto ? (
            <Img src={shop.signboardPhoto.sizes.sm} alt="" className="aspect-[4/3] w-28 rounded-[8px] object-cover sm:w-36" loading="lazy" />
          ) : (
            <span className="flex aspect-[4/3] w-28 items-center justify-center rounded-[8px] bg-primary-soft sm:w-36" />
          )}
          <Avatar src={shop.logo?.sizes.sm} name={shop.name} size="sm" className="absolute -bottom-2 -left-2 border-2 border-surface" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-[17px] font-semibold">{shop.name}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <span>{shop.category?.name ?? 'Shop'}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {distance(distanceM ?? shop.distanceM)}
            </span>
            <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>{shop.isOpenNow ? 'Open now' : 'Closed'}</span>
          </p>
          {shop.addressLine && <p className="truncate text-sm text-muted">{shop.addressLine}</p>}
          <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
            {shop.liveOffers > 0 && <Badge tone="primary">{shop.liveOffers} offers</Badge>}
            {shop.liveCoupons > 0 && (
              <Badge tone="accent">
                <TicketPercent className="size-3" aria-hidden /> {shop.liveCoupons} coupons
              </Badge>
            )}
            <Badge tone="neutral">
              <Users className="size-3" aria-hidden /> {shop.followerCount.toLocaleString('en-IN')}
            </Badge>
          </div>
        </div>
      </Card>
    </Link>
  );
}
