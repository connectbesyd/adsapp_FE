'use client';

import { type PublicShop, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, IconButton, Img } from '@adsapp/ui';
import { Flag, MapPin, MessageCircle, Navigation, Phone, UserCheck, UserPlus } from 'lucide-react';
import { ShareButton } from '@/components/share-button';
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
}: {
  shop: PublicShop;
  distanceM: number | null;
  following: boolean;
  followBusy: boolean;
  onFollow: () => void;
  onReport: () => void;
}) {
  const cover = shop.bannerImage ?? shop.signboardPhoto;
  const mapsUrl = shop.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${shop.location.lat},${shop.location.lng}`
    : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <Card className="overflow-hidden sm:p-[18px]">
        <div className="relative aspect-[3/1] w-full overflow-hidden bg-primary-soft sm:rounded-card">
          {cover && (
            <Img src={cover.url} srcSet={imageSrcSet(cover)} sizes="(min-width: 1024px) 1024px, 100vw" alt="" className="size-full object-cover" />
          )}
        </div>
        <div className="flex flex-col gap-4 px-4 pb-4 sm:px-2 sm:pb-0">
          <div className="flex flex-wrap items-end gap-4">
            <Avatar
              src={shop.logo?.sizes.md}
              name={shop.name}
              size="xl"
              className="-mt-14 border-4 border-surface sm:-mt-16"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1 pt-2">
              <h1 className="text-2xl leading-tight font-semibold sm:text-[28px]">{shop.name}</h1>
              <p className="flex flex-wrap items-center gap-2 text-[15px] text-muted">
                {shop.category?.name ?? 'Shop'}
                {shop.areaName && <span>· {shop.areaName}</span>}
                <Badge tone={shop.isOpenNow ? 'success' : 'danger'}>
                  {shop.isOpenNow ? 'Open now' : 'Closed'}
                </Badge>
              </p>
            </div>
            <dl className="flex gap-6 text-center">
              <div>
                <dd className="text-xl font-semibold text-primary">{shop.followerCount.toLocaleString('en-IN')}</dd>
                <dt className="text-sm text-muted">Followers</dt>
              </div>
              <div>
                <dd className="text-xl font-semibold text-primary">{shop.offers.length}</dd>
                <dt className="text-sm text-muted">Live offers</dt>
              </div>
            </dl>
          </div>
          {shop.description && <p className="text-[15px] leading-relaxed text-ink">{shop.description}</p>}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={following ? 'accent' : 'primary'}
              loading={followBusy}
              aria-pressed={following}
              leftIcon={following ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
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
            <IconButton label="Report this shop" tone="grey" onClick={onReport} className="ml-auto">
              <Flag className="size-5" />
            </IconButton>
          </div>
        </div>
      </Card>

      <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-[18px]">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
            <MapPin className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {[shop.addressLine, shop.landmark].filter(Boolean).join(' · ') || 'Address not added'}
            </p>
            <p className="text-sm text-muted">
              {distanceM != null && `${fmtDistance(distanceM)} away · `}
              {todaysHours(shop.timings)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {mapsUrl && (
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Directions" title="Directions" className="flex size-11 items-center justify-center rounded-full bg-canvas hover:bg-[#e7e7e7]">
              <Navigation className="size-5" />
            </a>
          )}
          {(shop.landline || shop.whatsapp) && (
            <a href={`tel:${(shop.landline ?? shop.whatsapp)!.replace(/\s/g, '')}`} aria-label="Call" title="Call" className="flex size-11 items-center justify-center rounded-full bg-canvas hover:bg-[#e7e7e7]">
              <Phone className="size-5" />
            </a>
          )}
          {shop.whatsapp && (
            <a href={`https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp" className="flex size-11 items-center justify-center rounded-full bg-[#e3f6ea] text-success hover:bg-[#d2f0dd]">
              <MessageCircle className="size-5" />
            </a>
          )}
        </div>
      </Card>
    </div>
  );
}
