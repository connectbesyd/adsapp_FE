'use client';

import { type AppNotification } from '@adsapp/shared';
import { cn, CountBadge, Skeleton } from '@adsapp/ui';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { ago } from '@/lib/format';
import { useMarkRead, useNotifications } from '@/queries/account';
import { NOTIFICATION_ICONS } from './notifications-view';

/** How many of the latest notifications the drop-down shows. */
const LATEST = 6;

/**
 * The header bell on tablets and laptops (U-13, 16 Dec 2026): a tap opens a
 * drop-down with the latest notifications, and "See all notifications" opens
 * the full page. The list loads only while the drop-down is open. Phones keep
 * the bell as a link to the page.
 */
export function NotificationsMenu({ unread }: { unread: number }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();
  const list = useNotifications(false, { limit: LATEST, active: open });
  const mark = useMarkRead();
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
          className="border-line bg-surface text-ink shadow-pop animate-fade-in absolute top-[calc(100%+8px)] right-0 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[14px] border"
        >
          <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
            <h2 className="text-base font-semibold">Notifications</h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => mark.mutate({ all: true })}
                disabled={mark.isPending}
                className="text-primary-ink hover:bg-subtle -mr-2 min-h-9 rounded-full px-3 text-sm font-semibold disabled:opacity-60"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[min(60dvh,440px)] overflow-y-auto overscroll-contain">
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
                  Follow shops to hear about their new offers and coupons.
                </p>
              </div>
            ) : (
              <ul className="divide-line flex flex-col divide-y">
                {items.map((n) => (
                  <li key={n.id}>
                    <Row n={n} onOpen={() => openOne(n)} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="border-line text-primary-ink hover:bg-subtle flex min-h-12 items-center justify-center border-t text-sm font-semibold"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

function Row({ n, onOpen }: { n: AppNotification; onOpen: () => void }) {
  const Icon = NOTIFICATION_ICONS[n.type] ?? Bell;
  const body = (
    <>
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full',
          n.read ? 'bg-canvas text-muted' : 'bg-primary-soft text-primary-ink',
        )}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('line-clamp-2 text-sm', n.read ? 'font-medium' : 'font-semibold')}>
          {n.title}
        </span>
        <span className="text-muted line-clamp-2 text-xs">{n.body}</span>
        <span className="text-muted text-xs" suppressHydrationWarning>
          {ago(n.createdAt)}
        </span>
      </span>
      {!n.read && (
        <span className="bg-primary mt-1.5 size-2.5 shrink-0 rounded-full" aria-label="Unread" />
      )}
    </>
  );
  const cls = cn(
    'flex w-full gap-3 px-4 py-3 text-left',
    !n.read && 'bg-primary-soft/30',
    'hover:bg-subtle',
  );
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
