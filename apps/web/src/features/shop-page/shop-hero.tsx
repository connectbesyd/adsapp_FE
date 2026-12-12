'use client';

import { type PublicShop, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, IconButton, Img } from '@adsapp/ui';
import {
  Flag,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShoppingBag,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { SaveButton } from '@/components/save-button';
import { ShareButton } from '@/components/share-button';
import { useSave } from '@/queries/actions';
import { distance as fmtDistance } from '@/lib/format';
import { todaysHours } from './timings';

/** Top of the shop page (prototype_pg_shop.png): banner, logo, name, counts, actions (U-08). */
export function ShopHero({
  shop,
  distanceM,
  following,
  followBusy,
  onFollow,
  onReport,
  onOrder,
}: {
  shop: PublicShop;
  distanceM: number | null;
  following: boolean;
  followBusy: boolean;
  onFollow: () => void;
  onReport: () => void;
  /** Shown only for shops that take orders: opens the items to order. */
  onOrder?: () => void;
}) {
  const cover = shop.bannerImage ?? shop.signboardPhoto;
  const save = useSave('shops', shop.id, shop.isSaved);
  const mapsUrl = shop.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${shop.location.lat},${shop.location.lng}`
    : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <Card className="overflow-hidden sm:p-[18px]">
        <div className="bg-primary-soft sm:rounded-card relative aspect-[3/1] w-full overflow-hidden">
          {cover && (
            <Img
              src={cover.url}
              srcSet={imageSrcSet(cover)}
              sizes="(min-width: 1024px) 1024px, 100vw"
              alt=""
              className="size-full object-cover"
            />
          )}
        </div>
        <div className="flex flex-col gap-4 px-4 pb-4 sm:px-2 sm:pb-0">
          <div className="flex flex-wrap items-end gap-4">
            <Avatar
              src={shop.logo?.sizes.md}
              name={shop.name}
              size="xl"
              className="border-surface -mt-10 size-20 border-4 sm:-mt-16 sm:size-28"
            />
            <div className="flex min-w-0 basis-full flex-col gap-1 sm:flex-1 sm:basis-auto sm:pt-2">
              <h1 className="line-clamp-2 text-[22px] leading-tight font-semibold break-words sm:text-[28px]">
                {shop.name}
              </h1>
              <p className="text-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px]">
                <span>{shop.category?.name ?? 'Shop'}</span>
                {shop.place && <span>· {shop.place.name}</span>}
                <span>
                  <Badge tone={shop.isOpenNow ? 'success' : 'danger'}>
                    {shop.isOpenNow ? 'Open now' : 'Closed'}
                  </Badge>
                </span>
              </p>
            </div>
            <dl className="flex w-full justify-start gap-8 text-center sm:w-auto sm:gap-6">
              <div>
                <dd className="text-primary text-xl font-semibold">
                  {shop.followerCount.toLocaleString('en-IN')}
                </dd>
                <dt className="text-muted text-sm">Followers</dt>
              </div>
              <div>
                <dd className="text-primary text-xl font-semibold">{shop.offers.length}</dd>
                <dt className="text-muted text-sm">Live offers</dt>
              </div>
            </dl>
          </div>
          {shop.description && (
            <p className="text-ink text-[15px] leading-relaxed">{shop.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={following ? 'accent' : 'primary'}
              loading={followBusy}
              aria-pressed={following}
              leftIcon={
                following ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />
              }
              onClick={onFollow}
            >
              {following ? 'Following' : 'Follow'}
            </Button>
            <ShareButton
              variant="button"
              title={shop.name}
              text={`${shop.name} on Adsapp`}
              path={`/s/${shop.slug}`}
            />
            <SaveButton what="shop" variant="button" saved={save.saved} onToggle={save.toggle} />
            {onOrder && (
              <Button
                variant="soft"
                leftIcon={<ShoppingBag className="size-4" />}
                onClick={onOrder}
              >
                Order
              </Button>
            )}
            <IconButton label="Report this shop" tone="grey" onClick={onReport} className="ml-auto">
              <Flag className="size-5" />
            </IconButton>
          </div>
        </div>
      </Card>

      {/* Phones: the address gets the full width and the actions sit below it with labels (UX P1-13). */}
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-[18px]">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="bg-accent-soft text-accent-ink flex size-10 shrink-0 items-center justify-center rounded-full">
            <MapPin className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="line-clamp-2 font-semibold break-words">
              {[shop.addressLine, shop.landmark].filter(Boolean).join(' · ') || 'Address not added'}
            </p>
            <p className="text-muted text-sm">
              {distanceM != null && `${fmtDistance(distanceM)} away · `}
              {todaysHours(shop.timings)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Directions"
              className="bg-canvas hover:bg-canvas-hover flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-control px-1 text-xs font-semibold sm:size-11 sm:flex-none sm:rounded-full sm:px-0"
            >
              <Navigation className="size-5" aria-hidden />
              <span className="sm:sr-only">Directions</span>
            </a>
          )}
          {(shop.landline || shop.whatsapp) && (
            <a
              href={`tel:${(shop.landline ?? shop.whatsapp)!.replace(/\s/g, '')}`}
              title="Call"
              className="bg-canvas hover:bg-canvas-hover flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-control px-1 text-xs font-semibold sm:size-11 sm:flex-none sm:rounded-full sm:px-0"
            >
              <Phone className="size-5" aria-hidden />
              <span className="sm:sr-only">Call</span>
            </a>
          )}
          {shop.whatsapp && (
            <a
              href={`https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              title="WhatsApp"
              className="text-success flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-control bg-success-soft px-1 text-xs font-semibold hover:bg-success-soft-hover sm:size-11 sm:flex-none sm:rounded-full sm:px-0"
            >
              <MessageCircle className="size-5" aria-hidden />
              <span className="sm:sr-only">WhatsApp</span>
            </a>
          )}
        </div>
      </Card>
    </div>
  );
}
