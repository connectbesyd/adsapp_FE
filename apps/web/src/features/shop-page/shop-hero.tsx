'use client';

import { type PublicShop, imageSrcSet } from '@adsapp/shared';
import { FEED_SINGLE } from '@/lib/image-sizes';
import { Avatar, Badge, Button, Card, cn, IconButton, Img } from '@adsapp/ui';
import { ArrowRight, ArrowUpRight, Check, ScanQrCode } from 'lucide-react';
import { Flag, MapPin, Megaphone, ShoppingBag, StorePlus, Ticket } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { SaveButton } from '@/components/save-button';
import { useSave } from '@/queries/actions';
import { distance as fmtDistance } from '@/lib/format';
import { ShopQrSheet } from './shop-qr-sheet';
import { ShopSocialRow } from './shop-social-row';
import { todaysHours } from './hours';
import { BackButton } from '@/components/back-button';
import { FULL_WIDTH_ON_PHONE } from '@/components/feed-post';

/**
 * Top of the shop page (U-08): banner, centred logo and name, followers and
 * posts, follow/save, directions and QR code, social links, and for the
 * shop's own owner the post-an-offer and scratch-card shortcuts.
 */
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
  // The first photo is the cover (25 Dec 2026).
  const cover = shop.photos[0];
  const save = useSave('shops', shop.id, shop.isSaved);
  const [qrOpen, setQrOpen] = useState(false);
  const mapsUrl = shop.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${shop.location.lat},${shop.location.lng}`
    : null;
  const status = [todaysHours(shop.timings), distanceM != null && `${fmtDistance(distanceM)} away`]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <Card
        className={cn(
          // On phones the banner sits right under the top bar, no grey strip (owner, 20 Dec 2026).
          'flex flex-col items-center overflow-hidden p-3 text-center max-sm:-mt-3 sm:p-[18px]',
          FULL_WIDTH_ON_PHONE,
        )}
      >
        {/* Taller than the old 3:1 (owner, 19 Dec 2026); on phones it runs edge to edge across the top. */}
        <div className="bg-primary-soft relative aspect-[2/1] w-full overflow-hidden rounded-[14px] max-sm:-mx-3 max-sm:-mt-3 max-sm:w-[calc(100%+1.5rem)] max-sm:rounded-none sm:aspect-[5/2]">
          {cover && (
            <Img
              src={cover.url}
              srcSet={imageSrcSet(cover)}
              sizes={FEED_SINGLE}
              // The first thing on the page: load it at once.
              fetchPriority="high"
              loading="eager"
              alt=""
              className="size-full object-cover"
            />
          )}
          <BackButton overlay fallback="/" className="absolute top-2 left-2" />
          {!shop.isOwner && (
            <IconButton
              label="Report this shop"
              tone="plain"
              size="sm"
              onClick={onReport}
              className="bg-surface/85 hover:bg-surface absolute top-2 right-2 backdrop-blur-sm"
            >
              <Flag className="size-4" />
            </IconButton>
          )}
        </div>
        <Avatar
          src={shop.logo?.sizes.md}
          srcSet={imageSrcSet(shop.logo)}
          name={shop.name}
          size="xl"
          className="border-surface shadow-pop relative -mt-14 size-28 border-4 sm:-mt-20 sm:size-36"
        />

        <h1 className="mt-3 line-clamp-2 px-2 text-xl leading-tight font-semibold break-words sm:text-2xl">
          {shop.name}
        </h1>
        <p className="text-muted mt-1 text-sm">{shop.category?.name ?? 'Shop'}</p>
        <p className="text-muted mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
          <Badge tone={shop.isOpenNow ? 'success' : 'danger'}>
            {shop.isOpenNow ? 'Open now' : 'Closed'}
          </Badge>
          {status && <span>{status}</span>}
        </p>
        {shop.description && (
          <p className="text-ink mt-3 max-w-prose px-2 text-sm leading-relaxed">
            {shop.description}
          </p>
        )}

        <dl className="mt-5 grid w-full max-w-xs grid-cols-2">
          <Stat label="Followers" value={shop.followerCount} />
          <Stat label="Posts" value={shop.offers.length} />
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {/* An owner doesn't follow or report their own shop. */}
          {!shop.isOwner && (
            <Button
              variant={following ? 'accent' : 'primary'}
              loading={followBusy}
              aria-pressed={following}
              leftIcon={
                following ? (
                  <Check className="size-4" strokeWidth={2.5} />
                ) : (
                  <StorePlus className="size-5" />
                )
              }
              onClick={onFollow}
            >
              {following ? 'Following' : 'Follow'}
            </Button>
          )}
          <SaveButton what="shop" variant="button" saved={save.saved} onToggle={save.toggle} />
          {onOrder && (
            <Button variant="soft" leftIcon={<ShoppingBag className="size-4" />} onClick={onOrder}>
              Order
            </Button>
          )}
        </div>

        <div className="border-line mt-5 grid w-full grid-cols-2 border-t pt-3 text-left">
          <Tile
            href={mapsUrl}
            icon={<MapPin className="size-5" aria-hidden />}
            tone="bg-success-soft text-success"
            title={
              <>
                <span className="truncate">{shop.place?.name ?? 'Directions'}</span>
                {mapsUrl && <ArrowUpRight className="text-muted size-3.5 shrink-0" aria-hidden />}
              </>
            }
            subtitle={shop.place?.district ?? (shop.addressLine || 'Location not added')}
            label={mapsUrl ? `Directions to ${shop.name}` : undefined}
          />
          <div className="border-line border-l">
            <Tile
              onClick={() => setQrOpen(true)}
              icon={<ScanQrCode className="size-5" aria-hidden />}
              tone="bg-accent-soft text-accent-ink"
              title={<span className="truncate">Share QR code</span>}
              subtitle="Scan or share"
            />
          </div>
        </div>
      </Card>

      <ShopSocialRow shop={shop} />

      {shop.isOwner && (
        <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
          <OwnerAction
            href="/shop/offers/new"
            title="Post your offers"
            subtitle="Reach customers near your shop"
            icon={<Megaphone className="text-primary size-6" aria-hidden />}
            tone="bg-primary hover:bg-primary-hover"
          />
          <OwnerAction
            href="/shop/offers/new-coupon"
            title="Create scratch cards"
            subtitle="Coupons people scratch to win"
            icon={<Ticket className="text-accent-strong size-6" aria-hidden />}
            tone="bg-accent-strong hover:bg-accent-hover"
          />
        </div>
      )}

      <ShopQrSheet
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        id={shop.id}
        name={shop.name}
        slug={shop.slug}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    // dt before dd (valid <dl>, read as "Followers 2"); the label shows above the number.
    <div className="flex flex-col gap-1">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="text-base leading-none font-semibold tabular-nums">
        {value.toLocaleString('en-IN')}
      </dd>
    </div>
  );
}

/** One half of the directions / QR row: a link, a button, or plain text when there's nowhere to go. */
function Tile({
  href,
  onClick,
  icon,
  tone,
  title,
  subtitle,
  label,
}: {
  href?: string | null;
  onClick?: () => void;
  icon: ReactNode;
  tone: string;
  title: ReactNode;
  subtitle: string;
  label?: string;
}) {
  const body = (
    <>
      {/* Read before the visible text, so the name still contains it (label-in-name). */}
      {label && <span className="sr-only">{label}: </span>}
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full sm:size-11 ${tone}`}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-1 text-sm font-semibold">{title}</span>
        <span className="text-muted truncate text-xs sm:text-sm">{subtitle}</span>
      </span>
    </>
  );
  const cls =
    'flex min-h-14 w-full items-center gap-2 rounded-control px-1.5 py-1.5 sm:gap-3 sm:px-3';
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${cls} hover:bg-subtle`}>
        {body}
      </a>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={`${cls} hover:bg-subtle text-left`}>
        {body}
      </button>
    );
  return <div className={cls}>{body}</div>;
}

/** Owner shortcut card: white icon disc, title and line, arrow. */
function OwnerAction({
  href,
  title,
  subtitle,
  icon,
  tone,
}: {
  href: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  tone: string;
}) {
  return (
    <Link
      href={href}
      className={`rounded-card flex items-center gap-4 p-4 text-white transition-colors sm:p-5 ${tone}`}
    >
      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white">
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-semibold">{title}</span>
        <span className="text-sm text-white/85">{subtitle}</span>
      </span>
      <ArrowRight className="size-6 shrink-0" aria-hidden />
    </Link>
  );
}
