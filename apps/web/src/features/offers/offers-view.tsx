'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type OfferState, type OfferStatsList, type OwnerOffer } from '@adsapp/shared';
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Img,
  Notice,
  Tabs,
  UsageMeter,
  Skeleton,
} from '@adsapp/ui';
import { Pencil, Plus } from 'lucide-react';
import { BarChart3, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { CouponArt } from '@/features/coupons/coupon-art';
import { date, plural } from '@/lib/format';

const STATE: Record<OfferState, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  scheduled: { label: 'Scheduled', tone: 'primary' },
  live: { label: 'Live', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  expired: { label: 'Expired', tone: 'neutral' },
  ended: { label: 'Ended', tone: 'neutral' },
  removed: { label: 'Removed by Adsapp', tone: 'danger' },
};

type Group = 'live' | 'drafts' | 'paused' | 'ended';
const GROUPS: Record<Group, OfferState[]> = {
  live: ['live', 'scheduled'],
  drafts: ['draft'],
  paused: ['paused'],
  ended: ['expired', 'ended', 'removed'],
};

type Action = 'publish' | 'pause' | 'end';

/**
 * Offers and coupons (S-05, S-08, S-09, S-15): offer posts (with or without a
 * coupon) and coupon-only posts. Limits are enforced by the server.
 */
export function OffersView({
  offers,
  stats,
  usage,
  usageLoading,
  onAction,
  onUpgrade,
  more,
}: {
  offers: OwnerOffer[];
  /** More pages (50 each): live, drafts and paused come first, ended ones later. */
  more: { hasMore: boolean; loading: boolean; onLoad: () => void };
  stats: OfferStatsList | null;
  /** Owner only (billing); staff see no meter. */
  usage: {
    offers: { used: number; limit: number };
    coupons: { used: number; limit: number };
  } | null;
  /** Holds the meter's place while it loads, so the list doesn't jump. */
  usageLoading?: boolean;
  onAction: (offer: OwnerOffer, action: Action) => Promise<void>;
  onUpgrade: () => void;
}) {
  const [group, setGroup] = useState<Group>('live');
  const [ending, setEnding] = useState<OwnerOffer | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; upgrade: boolean } | null>(null);
  const shown = offers.filter((o) => GROUPS[group].includes(o.state));
  const statsById = new Map(stats?.offers.map((s) => [s.offerId, s]));

  async function act(o: OwnerOffer, a: Action) {
    setBusy(o.id + a);
    setError(null);
    try {
      await onAction(o, a);
    } catch (e) {
      setError({ message: errorMessage(e), upgrade: isApiError(e, 'PLAN_LIMIT_REACHED') });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Offers & coupons"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/shop/offers/new-coupon"
              className="rounded-control border-line bg-surface hover:bg-subtle inline-flex h-11 items-center gap-2 border px-4 font-semibold"
            >
              <TicketPercent className="size-4" aria-hidden />
              New coupon
            </Link>
            <Link
              href="/shop/offers/new"
              className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 font-semibold text-white"
            >
              <Plus className="size-4" aria-hidden />
              New offer
            </Link>
          </div>
        }
      />
      {!usage && usageLoading && <Skeleton className="h-[138px] sm:h-[90px]" />}
      {usage && (
        <Card className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <UsageMeter label="Live offers" used={usage.offers.used} limit={usage.offers.limit} />
          <UsageMeter
            label="Coupons switched on"
            used={usage.coupons.used}
            limit={usage.coupons.limit}
          />
        </Card>
      )}
      {error && (
        <Notice
          tone="danger"
          action={
            error.upgrade && (
              <Button size="sm" onClick={onUpgrade}>
                Upgrade
              </Button>
            )
          }
        >
          {error.message}
        </Notice>
      )}
      <Card className="px-4 pt-1 sm:px-5">
        <Tabs<Group>
          label="Offers"
          className="border-none"
          value={group}
          onChange={setGroup}
          items={(Object.keys(GROUPS) as Group[]).map((g) => ({
            value: g,
            label: { live: 'Live', drafts: 'Drafts', paused: 'Paused', ended: 'Ended' }[g],
            count: offers.filter((o) => GROUPS[g].includes(o.state)).length,
          }))}
        />
      </Card>
      {shown.length === 0 ? (
        <Card>
          <EmptyState
            icon={<TicketPercent className="size-6" />}
            title="Nothing here"
            body={
              group === 'live'
                ? 'Publish an offer or a coupon and your followers hear about it.'
                : undefined
            }
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((o) => {
            const s = statsById.get(o.id);
            return (
              <li key={o.id}>
                <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:p-5">
                  {o.kind === 'coupon' ? (
                    <CouponArt
                      size="mini"
                      design={o.couponDesign}
                      discountLabel={o.discountLabel}
                    />
                  ) : o.poster ? (
                    <Img
                      src={o.poster.sizes.sm}
                      alt=""
                      className="aspect-[4/5] w-24 shrink-0 rounded-[8px] object-cover"
                    />
                  ) : (
                    <span className="bg-canvas text-muted flex aspect-[4/5] w-24 shrink-0 items-center justify-center rounded-[8px] text-xs">
                      No photo
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATE[o.state].tone}>{STATE[o.state].label}</Badge>
                      {o.kind === 'coupon' && <Badge tone="primary">Coupon only</Badge>}
                      <Badge tone="solid">{o.discountLabel}</Badge>
                    </div>
                    <p className="font-semibold break-words">{o.title}</p>
                    <p className="text-muted text-sm">
                      {date(o.validFrom, false)} – {date(o.validTo)}
                    </p>
                    {o.statusReason && <p className="text-danger text-sm">{o.statusReason}</p>}
                    {o.deletesAt && (
                      <p className="text-warning text-sm">
                        Photos and details are deleted on {date(o.deletesAt)}
                        {o.state === 'ended' || o.state === 'removed'
                          ? '. Insights keeps its numbers.'
                          : '. Change the dates to run it again, or Insights keeps only its numbers.'}
                      </p>
                    )}
                    {o.coupon && (
                      <p className="text-primary-ink text-sm">
                        {o.kind === 'coupon' ? '' : `Coupon ${o.coupon.isActive ? 'on' : 'off'} · `}
                        {o.coupon.claimedCount}/{o.coupon.totalLimit} claimed ·{' '}
                        {o.coupon.redeemedCount} redeemed
                      </p>
                    )}
                    {s && (
                      <p className="text-muted flex items-center gap-1.5 text-sm">
                        <BarChart3 className="size-4" aria-hidden /> {s.views} views ·{' '}
                        {plural(s.couponClicks, 'coupon tap')} · {plural(s.orders, 'order')} (30 days)
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
                    {o.state !== 'removed' && (
                      <Link
                        href={`/shop/offers/${o.id}`}
                        className="border-line hover:bg-subtle inline-flex h-9 pointer-coarse:h-11 items-center justify-center gap-1.5 rounded-[10px] border px-3 text-sm font-semibold"
                      >
                        <Pencil className="size-3.5" aria-hidden /> Edit
                      </Link>
                    )}
                    {(o.state === 'draft' || o.state === 'paused') && (
                      <Button
                        size="sm"
                        loading={busy === o.id + 'publish'}
                        onClick={() => void act(o, 'publish')}
                      >
                        Publish
                      </Button>
                    )}
                    {(o.state === 'live' || o.state === 'scheduled') && (
                      <Button
                        size="sm"
                        variant="soft"
                        loading={busy === o.id + 'pause'}
                        onClick={() => void act(o, 'pause')}
                      >
                        Pause
                      </Button>
                    )}
                    {['live', 'scheduled', 'paused'].includes(o.state) && (
                      <Button size="sm" variant="danger-soft" onClick={() => setEnding(o)}>
                        End
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {more.hasMore && (
        <Button
          variant="outline"
          className="self-center"
          loading={more.loading}
          onClick={more.onLoad}
        >
          Load more offers
        </Button>
      )}
      <ConfirmDialog
        open={ending !== null}
        onClose={() => setEnding(null)}
        title={ending?.kind === 'coupon' ? 'End this coupon?' : 'End this offer?'}
        body="It comes down now and can't be published again. Coupons already claimed stay valid until they expire."
        confirmLabel={ending?.kind === 'coupon' ? 'End coupon' : 'End offer'}
        tone="danger"
        loading={busy !== null}
        onConfirm={() => {
          if (ending) void act(ending, 'end').then(() => setEnding(null));
        }}
      />
    </div>
  );
}
