'use client';

import { type ClaimStatus, type WalletCoupon, imageSrcSet } from '@adsapp/shared';
import {
  Avatar,
  Badge,
  Button,
  Card,
  cn,
  EmptyState,
  ErrorState,
  Sheet,
  Skeleton,
  Tabs,
} from '@adsapp/ui';
import { CircleCheck, CircleX, Copy } from 'lucide-react';
import { MapPin, QrCode, TicketPercent } from '@/components/solid-icons';
import { toast } from 'sonner';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { StampQr } from '@/components/stamp-qr';
import { minBillNote } from '@/features/coupons/min-bill';
import { ScratchPanel } from '@/features/coupons/scratch-panel';
import { markScratched, useScratched } from '@/features/coupons/scratch-store';
import { todaysHours } from '@/features/shop-page/hours';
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
      <PageHeader title="Coupon wallet" />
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
        // keep-inset: on phones the coupons keep a small gap at the screen's sides, so each reads
        // as a whole ticket with its side notches (22 Dec 2026).
        <ul className="keep-inset flex flex-col gap-3 sm:gap-4">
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

/**
 * One coupon as a clean ticket (18 Dec 2026): shop, discount, title and terms on top; a
 * perforated line with cut-outs; then the code (copy), when it ends, and "Show QR code" across
 * the bottom. A coupon not yet scratched on this device shows the scratch panel in its place.
 */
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
    <Card className="relative flex flex-col overflow-hidden">
      <div className={cn('flex flex-col gap-3 p-4 sm:p-[18px]', !active && 'opacity-70')}>
        <div className="flex items-start gap-3">
          <Link href={`/s/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar
              src={shop.logo?.sizes.sm}
              srcSet={imageSrcSet(shop.logo)}
              name={shop.name}
              size="sm"
            />
            <div className="min-w-0">
              <p className="line-clamp-1 font-semibold break-words">{shop.name}</p>
              <p className="text-muted truncate text-xs">
                {d != null && (
                  <>
                    <MapPin className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
                    {distance(d)} ·{' '}
                  </>
                )}
                <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>
                  {shop.isOpenNow ? 'Open now' : 'Closed'}
                </span>
                {' · '}
                {todaysHours(shop.timings)}
              </p>
            </div>
          </Link>
          <Badge tone="solid" className="shrink-0">
            {offer.discountLabel}
          </Badge>
        </div>
        <div className="flex flex-col gap-1">
          <p className="leading-snug font-semibold break-words">{offer.title}</p>
          {minBillNote(offer.minBill, offer.title) && (
            <p className="text-sm font-medium">{minBillNote(offer.minBill, offer.title)}</p>
          )}
          {offer.terms && <p className="text-muted line-clamp-2 text-sm">{offer.terms}</p>}
        </div>
      </div>

      {/* The tear line: a dashed rule with a cut-out at each end, in the page colour. */}
      <div className="relative h-0" aria-hidden>
        <div className="border-line mx-4 border-t-2 border-dashed" />
        <span className="bg-page absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full" />
        <span className="bg-page absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full" />
      </div>

      <div className="flex flex-col gap-3 p-4 sm:p-[18px]">
        {active && !scratched ? (
          <ScratchPanel
            className="w-full rounded-[14px]"
            design={offer.couponDesign}
            label="Scratch for code"
            onReveal={() => markScratched(coupon.claimId)}
          >
            <div className="border-line flex h-20 flex-col items-center justify-center gap-0.5 rounded-[14px] border-2 border-dashed text-center">
              <p className="text-muted text-xs">Your code</p>
              <p className="font-mono text-2xl font-bold tracking-[0.18em]">{coupon.code}</p>
            </div>
          </ScratchPanel>
        ) : active ? (
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-muted text-xs font-semibold tracking-wide uppercase">Code</p>
                <button
                  type="button"
                  aria-label={`Copy code ${coupon.code}`}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(coupon.code)
                      .then(() => toast.success('Code copied'))
                      .catch(() => undefined)
                  }
                  className="border-line flex items-center gap-2 rounded-[10px] border-2 border-dashed px-3 py-1.5"
                >
                  <span className="font-mono text-xl font-bold tracking-[0.16em]">
                    {coupon.code}
                  </span>
                  <Copy className="text-muted size-4 shrink-0" aria-hidden />
                </button>
              </div>
              <div className="text-right" suppressHydrationWarning>
                <p className="text-muted text-xs">Use by {date(coupon.expiresAt, false)}</p>
                <p className="text-warning text-sm font-semibold">{endsIn(coupon.expiresAt)}</p>
              </div>
            </div>
            <Button block leftIcon={<QrCode className="size-4" />} onClick={onShow}>
              Show QR code
            </Button>
          </>
        ) : coupon.status === 'redeemed' ? (
          <p className="text-success flex items-center gap-1.5 text-sm font-semibold">
            <CircleCheck className="size-4" aria-hidden />
            Used {coupon.redeemedAt ? date(coupon.redeemedAt, false) : ''}
          </p>
        ) : (
          <p className="text-muted flex items-center gap-1.5 text-sm font-semibold">
            <CircleX className="size-4" aria-hidden />
            Expired {date(coupon.expiresAt, false)}
          </p>
        )}
      </div>
    </Card>
  );
}

function CouponCode({ coupon }: { coupon: WalletCoupon }) {
  return (
    <div className="flex flex-col items-center gap-4 pb-2 text-center">
      <p className="text-muted text-sm">
        {coupon.offer.discountLabel} at <strong className="text-ink">{coupon.shop.name}</strong>
      </p>
      <StampQr value={coupon.qrToken} label={`QR for coupon ${coupon.code}`} />
      <div>
        <p className="text-muted text-sm">Or read out the code</p>
        <p className="font-mono text-3xl font-bold tracking-[0.2em]">{coupon.code}</p>
      </div>
      <p className="text-muted text-sm">The shop scans it once. It can't be used again.</p>
    </div>
  );
}
