'use client';

import { type ClaimStatus, type WalletCoupon } from '@adsapp/shared';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Sheet,
  Skeleton,
  Tabs,
} from '@adsapp/ui';
import { MapPin, QrCode, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { ScratchPanel } from '@/features/coupons/scratch-panel';
import { markScratched, useScratched } from '@/features/coupons/scratch-store';
import { todaysHours } from '@/features/shop-page/timings';
import { date, distance, endsIn, haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';

/**
 * Coupon wallet (U-15): active, redeemed, expired; code and QR for the
 * counter. An active coupon not yet scratched on this device shows the
 * scratch card over its code first.
 */
export function WalletView({
  status,
  onStatusChange,
  coupons,
  state,
  onRetry,
}: {
  status: ClaimStatus;
  onStatusChange: (s: ClaimStatus) => void;
  coupons: WalletCoupon[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
}) {
  const [showing, setShowing] = useState<WalletCoupon | null>(null);
  const scratched = useScratched();

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Coupon wallet" subtitle="Show a coupon at the shop counter to use it." />
      <Card className="px-4 pt-1 sm:px-[18px]">
        <Tabs<ClaimStatus>
          label="Coupons"
          value={status}
          onChange={onStatusChange}
          className="border-none"
          items={[
            { value: 'active', label: 'Active' },
            { value: 'redeemed', label: 'Used' },
            { value: 'expired', label: 'Expired' },
          ]}
        />
      </Card>

      {state === 'loading' ? (
        <>
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </>
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : coupons.length === 0 ? (
        <Card>
          <EmptyState
            icon={<TicketPercent className="size-6" />}
            title={
              status === 'active'
                ? 'No coupons yet'
                : status === 'redeemed'
                  ? 'No used coupons'
                  : 'No expired coupons'
            }
            body={
              status === 'active' ? 'Tap “Get coupon” on an offer and it lands here.' : undefined
            }
            action={
              status === 'active' ? (
                <Link
                  href="/?type=coupons"
                  className="text-primary-ink font-semibold hover:underline"
                >
                  Find coupons near you
                </Link>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-4">
          {coupons.map((c) => (
            <li key={c.claimId}>
              <CouponCard
                coupon={c}
                scratched={scratched.has(c.claimId)}
                onShow={() => setShowing(c)}
              />
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={showing !== null}
        onClose={() => setShowing(null)}
        title="Show this at the counter"
        size="sm"
      >
        {showing && <CouponCode coupon={showing} />}
      </Sheet>
    </div>
  );
}

function CouponCard({
  coupon,
  scratched,
  onShow,
}: {
  coupon: WalletCoupon;
  scratched: boolean;
  onShow: () => void;
}) {
  const { location } = useBrowseLocation();
  const { shop, offer } = coupon;
  const d = location && shop.location ? haversine(location, shop.location) : null;
  const active = coupon.status === 'active';

  return (
    <Card className="flex flex-col overflow-hidden sm:flex-row">
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-[18px]">
        <Link href={`/s/${shop.slug}`} className="flex items-center gap-3">
          <Avatar src={shop.logo?.sizes.sm} name={shop.name} size="sm" />
          <div className="min-w-0">
            <p className="line-clamp-2 break-words font-semibold">{shop.name}</p>
            <p className="text-muted flex flex-wrap items-center gap-x-1.5 text-sm">
              {d != null && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {distance(d)}
                </span>
              )}
              <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>
                {shop.isOpenNow ? 'Open now' : 'Closed'}
              </span>
              <span>· {todaysHours(shop.timings)}</span>
            </p>
          </div>
        </Link>
        <div className="flex flex-col gap-1">
          <Badge tone="solid" className="self-start">
            {offer.discountLabel}
          </Badge>
          <p className="leading-snug font-semibold">{offer.title}</p>
          {offer.terms && <p className="text-muted line-clamp-2 text-sm">{offer.terms}</p>}
        </div>
      </div>
      <div className="border-line bg-subtle flex flex-col items-center justify-center gap-2 border-t border-dashed p-4 sm:w-56 sm:border-t-0 sm:border-l">
        {active && !scratched ? (
          <ScratchPanel
            className="w-full rounded-[14px]"
            design={offer.couponDesign}
            label="Scratch for code"
            onReveal={() => markScratched(coupon.claimId)}
          >
            <div className="bg-surface flex h-24 flex-col items-center justify-center gap-1 rounded-[14px] text-center">
              <p className="text-muted text-xs">Your code</p>
              <p className="font-mono text-2xl font-bold tracking-[0.18em]">{coupon.code}</p>
            </div>
          </ScratchPanel>
        ) : active ? (
          <>
            <p className="font-mono text-2xl font-bold tracking-[0.18em]">{coupon.code}</p>
            <p className="text-muted text-sm" suppressHydrationWarning>
              Use by {date(coupon.expiresAt, false)} ·{' '}
              {endsIn(coupon.expiresAt).replace('Ends', 'ends')}
            </p>
            <Button size="sm" leftIcon={<QrCode className="size-4" />} onClick={onShow}>
              Show QR
            </Button>
          </>
        ) : coupon.status === 'redeemed' ? (
          <Badge tone="success">
            Used {coupon.redeemedAt ? date(coupon.redeemedAt, false) : ''}
          </Badge>
        ) : (
          <Badge tone="danger">Expired {date(coupon.expiresAt, false)}</Badge>
        )}
      </div>
    </Card>
  );
}

function CouponCode({ coupon }: { coupon: WalletCoupon }) {
  return (
    <div className="flex flex-col items-center gap-4 pb-2 text-center">
      <p className="text-muted text-[15px]">
        {coupon.offer.discountLabel} at <strong className="text-ink">{coupon.shop.name}</strong>
      </p>
      <div className="rounded-card shadow-pop bg-white p-4">
        <QRCodeSVG
          value={coupon.qrToken}
          size={220}
          level="M"
          marginSize={1}
          title={`QR for coupon ${coupon.code}`}
        />
      </div>
      <div>
        <p className="text-muted text-sm">Or read out the code</p>
        <p className="font-mono text-3xl font-bold tracking-[0.2em]">{coupon.code}</p>
      </div>
      <p className="text-muted text-sm">The shop scans it once. It can't be used again.</p>
    </div>
  );
}
