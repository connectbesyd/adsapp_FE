'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type OfferState, type OfferStatsList, type OwnerOffer } from '@adsapp/shared';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Notice,
  Tabs,
  UsageMeter,
  Skeleton,
} from '@adsapp/ui';
import { Plus } from 'lucide-react';
import { TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { useCanBuy } from '@/lib/native';
import { type OfferAction, OfferRows } from './offer-rows';

type Group = 'live' | 'drafts' | 'paused' | 'ended';
const GROUPS: Record<Group, OfferState[]> = {
  live: ['live', 'scheduled'],
  drafts: ['draft'],
  paused: ['paused'],
  ended: ['expired', 'ended', 'removed'],
};

/**
 * Offers and coupons (S-05, S-08, S-09, S-15): offer posts (with or without a
 * coupon) and coupon-only posts. Limits are enforced by the server.
 */
export function OffersView({
  offers,
  stats,
  showStats,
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
  /** Owner only: staff see no numbers. */
  showStats: boolean;
  /** Owner only (billing); staff see no meter. */
  usage: {
    offers: { used: number; limit: number };
    coupons: { used: number; limit: number };
  } | null;
  /** Holds the meter's place while it loads, so the list doesn't jump. */
  usageLoading?: boolean;
  onAction: (offer: OwnerOffer, action: OfferAction) => Promise<void>;
  onUpgrade: () => void;
}) {
  const [group, setGroup] = useState<Group>('live');
  const [ending, setEnding] = useState<OwnerOffer | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: OfferAction } | null>(null);
  const [error, setError] = useState<{ message: string; upgrade: boolean } | null>(null);
  const canBuy = useCanBuy();
  const shown = offers.filter((o) => GROUPS[group].includes(o.state));
  const statsById = new Map(stats?.offers.map((s) => [s.offerId, s]));

  async function act(o: OwnerOffer, a: OfferAction) {
    setBusy({ id: o.id, action: a });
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
            error.upgrade &&
            canBuy && (
              <Button size="sm" onClick={onUpgrade}>
                Upgrade
              </Button>
            )
          }
        >
          {error.message}
        </Notice>
      )}
      <Card>
        <div className="border-line flex items-center justify-between gap-4 border-b px-2 pt-1 sm:px-3">
          <Tabs<Group>
            label="Offers"
            className="min-w-0 border-none"
            value={group}
            onChange={setGroup}
            items={(Object.keys(GROUPS) as Group[]).map((g) => ({
              value: g,
              label: { live: 'Live', drafts: 'Drafts', paused: 'Paused', ended: 'Ended' }[g],
              count: offers.filter((o) => GROUPS[g].includes(o.state)).length,
            }))}
          />
          {showStats && shown.length > 0 && (
            <p className="text-muted hidden shrink-0 px-2 text-sm xl:block">
              Numbers are for the last 30 days
            </p>
          )}
        </div>
        {shown.length === 0 ? (
          <EmptyState
            icon={<TicketPercent className="size-6" />}
            title="Nothing here"
            body={
              group === 'live'
                ? 'Publish an offer or a coupon and your followers hear about it.'
                : undefined
            }
          />
        ) : (
          <OfferRows
            offers={shown}
            stats={statsById}
            showStats={showStats}
            busy={busy}
            onAction={(o, a) => void act(o, a)}
            onEnd={setEnding}
          />
        )}
      </Card>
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
