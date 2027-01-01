'use client';

import { type AppNotification, type NotificationType, type ShopRole } from '@adsapp/shared';
import { cn, CountBadge, Skeleton } from '@adsapp/ui';
import { SeeAll } from '@/components/see-all';
import { Bell } from '@/components/solid-icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { ago } from '@/lib/format';
import { useMarkRead, useNotifications } from '@/queries/account';
import { NOTHING_YET, NOTIFICATION_ICONS } from './notifications-view';

/** How many of the latest notifications the drop-down shows. */
const LATEST = 5;

/**
 * The header bell (U-13, 16 Dec 2026): a tap opens a
 * drop-down with the latest notifications, and "See all notifications" opens
 * the full page. The list loads only while the drop-down is open.
 * Used in the desktop header, the phone top bar and the shop dashboard's bar (`shop`: who is
 * logged in there; "See all" then stays in the dashboard).
 */
export function NotificationsMenu({ unread, shop }: { unread: number; shop?: ShopRole }) {
  const staff = shop === 'staff';
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();
  const list = useNotifications(false, { limit: LATEST, active: open, staff });
  const mark = useMarkRead(staff);
  const items = list.data?.pages[0]?.notifications ?? [];

  // Close on a click outside, on Esc (focus back to the bell), and when the page changes.
  const close = useEffectEvent((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    close(false);
  }, [pathname]);

  function openOne(n: AppNotification) {
    if (!n.read) mark.mutate({ ids: [n.id] });
    if (n.link) setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'relative flex size-11 items-center justify-center rounded-full transition-colors',
          open ? 'bg-primary-soft text-primary-ink' : 'bg-canvas hover:bg-canvas-hover',
        )}
      >
        <Bell className="size-5" aria-hidden />
        <CountBadge count={unread} className="absolute -top-1 -right-1" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="border-line bg-surface text-ink animate-fade-in absolute top-[calc(100%+10px)] right-0 z-50 flex w-[min(340px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[22px] border p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28),0_2px_8px_rgba(15,23,42,0.06)]"
        >
          <h2 className="px-2.5 pt-1.5 pb-2 font-bold">Notifications</h2>

          <div className="scrollbar-none max-h-[min(60dvh,400px)] overflow-y-auto overscroll-contain">
            {list.isPending ? (
              <div className="flex flex-col gap-3 px-4 py-3" aria-busy="true">
                <span className="sr-only">Loading notifications</span>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="size-9 shrink-0 rounded-full" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : list.isError ? (
              <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                <p className="text-muted text-sm">Couldn’t load your notifications.</p>
                <button
                  type="button"
                  onClick={() => void list.refetch()}
                  className="text-primary-ink hover:bg-subtle min-h-9 rounded-full px-3 text-sm font-semibold"
                >
                  Try again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <span className="bg-primary-soft text-primary-ink flex size-11 items-center justify-center rounded-full">
                  <Bell className="size-5" aria-hidden />
                </span>
                <p className="font-semibold">Nothing here yet</p>
                <p className="text-muted text-sm">
                  {shop ? NOTHING_YET.shop : NOTHING_YET.customer}
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {items.map((n) => (
                  <li key={n.id}>
                    <Row n={n} onOpen={() => openOne(n)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <SeeAll
            href={shop ? '/shop/notifications' : '/notifications'}
            what="notifications"
            onClick={() => setOpen(false)}
            className="mb-0"
          />
        </div>
      )}
    </div>
  );
}

/** A soft colour per kind, so the list reads at a glance (18 Dec 2026). */
const TONES: Record<NotificationType, string> = {
  new_offer: 'bg-accent-soft text-accent-ink',
  new_coupon: 'bg-accent-soft text-accent-ink',
  coins_update: 'bg-accent-soft text-accent-ink',
  order_update: 'bg-primary-soft text-primary-ink',
  new_order: 'bg-primary-soft text-primary-ink',
  ticket_reply: 'bg-primary-soft text-primary-ink',
  video_update: 'bg-primary-soft text-primary-ink',
  banner_update: 'bg-primary-soft text-primary-ink',
  shop_status: 'bg-success-soft text-success',
  shop_open: 'bg-success-soft text-success',
  shop_tokens: 'bg-success-soft text-success',
  creator_update: 'bg-success-soft text-success',
  appointment_update: 'bg-success-soft text-success',
  report_outcome: 'bg-warning-soft text-warning',
  event_update: 'bg-warning-soft text-warning',
  new_appointment: 'bg-warning-soft text-warning',
  system: 'bg-primary-soft text-primary-ink',
};

function Row({ n, onOpen }: { n: AppNotification; onOpen: () => void }) {
  const Icon = NOTIFICATION_ICONS[n.type] ?? Bell;
  const body = (
    <>
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-[10px]',
          TONES[n.type] ?? 'bg-canvas text-muted',
        )}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('line-clamp-1 text-sm', n.read ? 'font-medium' : 'font-semibold')}>
          {n.title}
        </span>
        <span className="text-muted line-clamp-2 text-xs leading-snug">{n.body}</span>
        <span className="text-muted mt-0.5 text-[11px]" suppressHydrationWarning>
          {ago(n.createdAt)}
        </span>
      </span>
      {!n.read && (
        <span className="bg-primary mt-1 size-2 shrink-0 rounded-full" aria-label="Unread" />
      )}
    </>
  );
  const cls =
    'hover:bg-subtle flex w-full gap-3 rounded-[14px] px-2.5 py-2.5 text-left transition-colors';
  return n.link ? (
    <Link href={n.link} onClick={onOpen} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} className={cls}>
      {body}
    </button>
  );
}
