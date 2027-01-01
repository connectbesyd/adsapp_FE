'use client';

import {
  type OfferState,
  type OfferStatsList,
  type OwnerOffer,
  type PhotoShape,
} from '@adsapp/shared';
import { Badge, type BadgeTone, Button, cn, IconButton, Img } from '@adsapp/ui';
import { CircleStop, Ellipsis, Pause, Pencil } from 'lucide-react';
import { BarChart3, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { CouponArt } from '@/features/coupons/coupon-art';
import { minBillNote } from '@/features/coupons/min-bill';
import { date, plural } from '@/lib/format';

export type OfferAction = 'publish' | 'pause' | 'end';
type OfferStats = OfferStatsList['offers'][number];

const STATE: Record<OfferState, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  scheduled: { label: 'Scheduled', tone: 'primary' },
  live: { label: 'Live', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  expired: { label: 'Expired', tone: 'neutral' },
  ended: { label: 'Ended', tone: 'neutral' },
  removed: { label: 'Removed by Adsapp', tone: 'danger' },
};

/** Laptop table: post, then the three numbers (owner only), then the buttons. */
const COLUMNS = 'xl:grid xl:grid-cols-[minmax(0,1fr)_4.5rem_6.5rem_4.5rem_auto] xl:items-center';

/**
 * The owner's offers and coupons (28 Dec 2026), in the look of the items list: every post has
 * the same square picture tile with its whole photo in it, the numbers stand in columns on
 * laptops, and Pause and End are in the row's ⋯ menu.
 */
export function OfferRows({
  offers,
  stats,
  showStats,
  busy,
  onAction,
  onEnd,
}: {
  offers: OwnerOffer[];
  stats: ReadonlyMap<string, OfferStats>;
  /** Owner only; the columns keep their place while the numbers load. */
  showStats: boolean;
  /** The offer being changed. */
  busy: { id: string; action: OfferAction } | null;
  onAction: (offer: OwnerOffer, action: OfferAction) => void;
  /** Ending is final, so the page asks first. */
  onEnd: (offer: OwnerOffer) => void;
}) {
  // One width for every row's buttons, so the number columns line up under their headings.
  const publishable = offers.some(canPublish);
  const hasMenu = offers.some((o) => menuFor(o).length > 0);
  const actionsWidth = publishable
    ? hasMenu
      ? 'xl:w-[13.5rem]'
      : 'xl:w-[10rem]'
    : hasMenu
      ? 'xl:w-[7.5rem]'
      : 'xl:w-[4.5rem]';
  return (
    <>
      {showStats && (
        <div
          aria-hidden
          className={cn(
            'bg-subtle text-muted hidden gap-4 px-5 py-3 text-xs font-bold tracking-wide uppercase',
            COLUMNS,
          )}
        >
          <span className="pl-28">Post</span>
          <span className="text-right">Views</span>
          <span className="text-right">Coupon taps</span>
          <span className="text-right">Orders</span>
          <span className={actionsWidth} />
        </div>
      )}
      <ul className="divide-line divide-y">
        {offers.map((o) => (
          <OfferRow
            key={o.id}
            offer={o}
            stats={stats.get(o.id)}
            showStats={showStats}
            busy={busy?.id === o.id ? busy.action : null}
            actionsWidth={actionsWidth}
            onAction={(a) => onAction(o, a)}
            onEnd={() => onEnd(o)}
          />
        ))}
      </ul>
      {showStats && (
        <p className="border-line text-muted border-t px-4 py-3 text-xs sm:hidden">
          Numbers are for the last 30 days
        </p>
      )}
    </>
  );
}

/** A post Adsapp suspended stays down until Adsapp restores it; the owner can still edit or end it. */
const canPublish = (o: OwnerOffer) => o.state === 'draft' || (o.state === 'paused' && !o.suspended);
/** What the ⋯ menu offers in this state; nothing = no menu. */
function menuFor(o: OwnerOffer): Exclude<OfferAction, 'publish'>[] {
  if (o.state === 'live' || o.state === 'scheduled') return ['pause', 'end'];
  return o.state === 'paused' ? ['end'] : [];
}

function OfferRow({
  offer: o,
  stats,
  showStats,
  busy,
  actionsWidth,
  onAction,
  onEnd,
}: {
  offer: OwnerOffer;
  stats: OfferStats | undefined;
  showStats: boolean;
  busy: OfferAction | null;
  actionsWidth: string;
  onAction: (a: OfferAction) => void;
  onEnd: () => void;
}) {
  const menu = menuFor(o);
  const what = o.kind === 'coupon' ? 'coupon' : 'offer';
  return (
    <li
      className={cn(
        'flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5',
        showStats && COLUMNS,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
        <Picture offer={o} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="line-clamp-2 font-bold break-words md:text-[17px]">{o.title}</p>
            {o.suspended ? (
              <Badge tone="danger">Suspended by Adsapp</Badge>
            ) : (
              <Badge tone={STATE[o.state].tone}>{STATE[o.state].label}</Badge>
            )}
          </div>
          <p className="text-muted text-sm">
            <span className="text-ink font-semibold">{o.discountLabel}</span> ·{' '}
            {date(o.validFrom, false)} – {date(o.validTo)}
          </p>
          {o.coupon && (
            <p className="text-muted flex items-start gap-1.5 text-sm">
              <TicketPercent className="text-primary-ink mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {o.kind === 'coupon' ? 'Coupon only' : `Coupon ${o.coupon.isActive ? 'on' : 'off'}`}{' '}
                {minBillNote(o.minBill, o.title) && `· ${minBillNote(o.minBill, o.title)} `}·{' '}
                {o.coupon.claimedCount}/{o.coupon.totalLimit} claimed · {o.coupon.redeemedCount}{' '}
                redeemed
              </span>
            </p>
          )}
          {stats && (
            <p className="text-muted flex items-start gap-1.5 text-sm xl:hidden">
              <BarChart3 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {plural(stats.views, 'view')} · {plural(stats.couponClicks, 'coupon tap')} ·{' '}
                {plural(stats.orders, 'order')}
                <span className="max-sm:hidden"> (30 days)</span>
              </span>
            </p>
          )}
          {o.statusReason && <p className="text-danger text-sm">{o.statusReason}</p>}
          {o.deletesAt && (
            <p className="text-warning text-sm">
              Photos and details are deleted on {date(o.deletesAt)}
              {o.state === 'ended' || o.state === 'removed'
                ? '. Insights keeps its numbers.'
                : '. Change the dates to run it again, or Insights keeps only its numbers.'}
            </p>
          )}
        </div>
      </div>
      {showStats && (
        <>
          <Stat label="Views" value={stats?.views} />
          <Stat label="Coupon taps" value={stats?.couponClicks} />
          <Stat label="Orders" value={stats?.orders} />
        </>
      )}
      <div
        className={cn(
          'flex items-center gap-2 empty:hidden sm:justify-end xl:empty:flex',
          showStats && actionsWidth,
        )}
      >
        {canPublish(o) && (
          <Button
            variant="soft"
            className="max-sm:flex-1"
            loading={busy === 'publish'}
            onClick={() => onAction('publish')}
          >
            Publish
          </Button>
        )}
        {o.state !== 'removed' && (
          <Link
            href={`/shop/offers/${o.id}`}
            aria-label={`Edit ${o.title}`}
            className="rounded-control border-field bg-surface hover:bg-subtle inline-flex h-10 items-center justify-center gap-2 border px-4 text-sm font-bold max-sm:flex-1 pointer-coarse:h-11"
          >
            <Pencil className="size-4 sm:hidden" aria-hidden />
            Edit
          </Link>
        )}
        {menu.length > 0 && (
          <RowMenu
            label={`More options for ${o.title}`}
            busy={busy === 'pause' || busy === 'end'}
            items={menu.map((a) =>
              a === 'pause'
                ? {
                    label: `Pause ${what}`,
                    icon: <Pause className="size-4" aria-hidden />,
                    onSelect: () => onAction('pause'),
                  }
                : {
                    label: `End ${what}`,
                    icon: <CircleStop className="size-4" aria-hidden />,
                    danger: true,
                    onSelect: onEnd,
                  },
            )}
          />
        )}
      </div>
    </li>
  );
}

/** The post's own shape inside the square tile, so no side of its photo is cut off. */
const SHAPES: Record<PhotoShape, string> = {
  tall: 'aspect-[4/5] h-full',
  square: 'size-full',
  wide: 'aspect-video w-full',
};
const TILE = 'size-20 shrink-0 overflow-hidden rounded-[12px] sm:size-24';

function Picture({ offer: o }: { offer: OwnerOffer }) {
  if (o.kind === 'coupon') {
    return (
      <CouponArt
        size="mini"
        design={o.couponDesign}
        discountLabel={o.discountLabel}
        className={cn(TILE, 'aspect-square sm:w-24')}
      />
    );
  }
  return (
    <span className={cn(TILE, 'bg-canvas text-muted flex items-center justify-center text-xs')}>
      {o.poster ? (
        <Img
          src={o.poster.sizes.sm}
          alt=""
          className={cn('object-cover', SHAPES[o.photoShape ?? 'tall'])}
        />
      ) : (
        'No photo'
      )}
    </span>
  );
}

/** One number of the laptop table; "–" while it loads or when there is none. */
function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <p
      className={cn(
        'hidden text-right tabular-nums xl:block',
        value ? 'text-ink text-[17px] font-bold' : 'text-muted',
      )}
    >
      <span className="sr-only">{label}: </span>
      {value === undefined ? '–' : value.toLocaleString('en-IN')}
    </p>
  );
}

interface MenuItem {
  label: string;
  icon: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

/** The row's ⋯ menu; opens upward when there is no room under it (last row, phone tab bar). */
function RowMenu({ label, busy, items }: { label: string; busy: boolean; items: MenuItem[] }) {
  const [open, setOpen] = useState<'down' | 'up' | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Close on a tap outside or Escape; focus the first item when it opens.
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('button')?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(null);
        trigger.current?.focus();
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const all = [...(menu.current?.querySelectorAll('button') ?? [])];
      const at = all.indexOf(document.activeElement as HTMLButtonElement);
      if (at < 0) return;
      e.preventDefault();
      all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function toggle() {
    if (open) return setOpen(null);
    const bottom = trigger.current?.getBoundingClientRect().bottom ?? 0;
    // 44 px an item, plus the phone's bottom tabs (64) and a little air.
    setOpen(window.innerHeight - bottom < items.length * 44 + 84 ? 'up' : 'down');
  }

  return (
    <div ref={root} className="relative shrink-0">
      <IconButton
        ref={trigger}
        label={label}
        tone="plain"
        disabled={busy}
        aria-busy={busy || undefined}
        aria-haspopup="menu"
        aria-expanded={open !== null}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
      >
        <Ellipsis className="size-5 rotate-90" />
      </IconButton>
      {open && (
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={label}
          className={cn(
            'border-line bg-surface absolute right-0 z-20 min-w-44 rounded-[10px] border p-1 shadow-lg',
            open === 'up' ? 'bottom-full mb-1' : 'top-full mt-1',
          )}
        >
          {items.map((i) => (
            <button
              key={i.label}
              type="button"
              role="menuitem"
              className={cn(
                'flex min-h-11 w-full items-center gap-2.5 rounded-[9px] px-3 text-sm font-semibold focus-visible:outline-none',
                i.danger
                  ? 'text-danger hover:bg-danger-soft focus-visible:bg-danger-soft'
                  : 'hover:bg-subtle focus-visible:bg-subtle',
              )}
              onClick={() => {
                setOpen(null);
                i.onSelect();
              }}
            >
              {i.icon} {i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
