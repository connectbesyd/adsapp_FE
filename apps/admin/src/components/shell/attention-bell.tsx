'use client';

import { type AdminOverview, type AppNotification } from '@adsapp/shared';
import { cn, CountBadge } from '@adsapp/ui';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { type AppIcon, BadgeCheck, Bell, Clapperboard, Coins, Flag, LifeBuoy } from '@/components/icons';
import { When } from '@/components/when';
import { type AttentionItem, attentionItems } from '@/lib/attention';
import { ago } from '@/lib/format';
import { alertHref, type TeamAlerts } from '@/lib/team-alerts';
import { useDropdown } from './use-dropdown';

/**
 * The header bell. The number on it is my unread alerts (28 Dec 2026): a request to decide, a ticket
 * given to me, a post many people report. Under it, those alerts, then how much waits for the whole
 * team, each line opening its page; those lines go away once the work is done. Both are read again
 * every minute.
 */
export function AttentionBell({ data, failed, alerts }: { /** Undefined: not loaded yet. */ data: AdminOverview | undefined; failed: boolean; alerts: TeamAlerts }) {
  const { open, setOpen, box, button, panelId } = useDropdown();
  const waiting = data ? attentionItems(data).filter((i) => i.count > 0) : [];
  const close = () => setOpen(false);

  return (
    <div ref={box} className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-label={`Notifications${alerts.unread ? `, ${alerts.unread.toLocaleString('en-IN')} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn('relative flex size-11 items-center justify-center rounded-full transition-colors', open ? 'bg-primary-soft text-primary-ink' : 'bg-canvas hover:bg-canvas-hover')}
      >
        <Bell className="size-5" aria-hidden />
        <CountBadge count={alerts.unread} className="absolute -top-1 -right-1" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="border-line bg-surface text-ink animate-fade-in absolute top-[calc(100%+10px)] right-0 z-50 flex max-h-[min(80dvh,640px)] w-[min(380px,calc(100vw-2rem))] scrollbar-none flex-col overflow-y-auto overscroll-contain rounded-[22px] border p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28),0_2px_8px_rgba(15,23,42,0.06)]"
        >
          <Alerts alerts={alerts} onOpen={close} />
          <h2 className="border-line mx-2.5 mt-2 border-t pt-3 pb-2 font-bold">Needs attention</h2>
          {!data ? (
            <Note>{failed ? 'Couldn’t load the numbers. Trying again in a minute.' : 'Loading…'}</Note>
          ) : waiting.length === 0 ? (
            <Note>
              <span className="text-ink block font-semibold">All done</span>
              No open reports, approvals, tickets or failed payments.
            </Note>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {waiting.map((i) => (
                <li key={i.href}>
                  <Row item={i} onOpen={close} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-muted px-4 py-4 text-center text-sm">{children}</p>;
}

const LINK_BUTTON = 'text-primary-ink hover:bg-primary-soft flex min-h-8 items-center rounded-full px-2.5 text-sm font-semibold pointer-coarse:min-h-11';

/** My alerts, newest first. */
function Alerts({ alerts, onOpen }: { alerts: TeamAlerts; onOpen: () => void }) {
  return (
    <>
      <div className="flex min-h-10 items-center justify-between gap-3 px-2.5 pb-1">
        <h2 className="font-bold">For you</h2>
        {alerts.unread > 0 && (
          <button type="button" onClick={alerts.onReadAll} className={cn(LINK_BUTTON, '-mr-1')}>
            Mark all read
          </button>
        )}
      </div>
      {alerts.state === 'loading' ? (
        <Note>Loading…</Note>
      ) : alerts.state === 'error' ? (
        <div className="flex flex-col items-center pb-2">
          <Note>Couldn’t load your alerts.</Note>
          <button type="button" onClick={alerts.onRetry} className={LINK_BUTTON}>
            Try again
          </button>
        </div>
      ) : alerts.items.length === 0 ? (
        <Note>Nothing yet. You are told here when a ticket is given to you or a request needs you.</Note>
      ) : (
        <>
          <ul className="flex flex-col gap-0.5">
            {alerts.items.map((n) => (
              <li key={n.id}>
                <AlertRow n={n} onRead={() => alerts.onRead(n)} onOpen={onOpen} />
              </li>
            ))}
          </ul>
          {alerts.hasMore && (
            <button type="button" onClick={alerts.onLoadMore} disabled={alerts.loadingMore} className={cn(LINK_BUTTON, 'self-center')}>
              {alerts.loadingMore ? 'Loading…' : 'Show older'}
            </button>
          )}
        </>
      )}
    </>
  );
}

/** The icon of the page the alert opens. */
const ALERT_ICONS: Record<string, AppIcon> = { approvals: BadgeCheck, tickets: LifeBuoy, moderation: Flag, creators: Clapperboard, payouts: Coins };

function AlertRow({ n, onRead, onOpen }: { n: AppNotification; onRead: () => void; onOpen: () => void }) {
  const href = alertHref(n.link);
  const Icon = ALERT_ICONS[href?.split('/')[1] ?? ''] ?? Bell;
  const body = (
    <>
      <span aria-hidden className={cn('flex size-10 shrink-0 items-center justify-center rounded-[12px]', n.read ? 'bg-canvas text-muted' : 'bg-primary-soft text-primary-ink')}>
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('text-sm break-words', n.read ? 'font-medium' : 'font-semibold')}>{n.title}</span>
        <span className="text-muted line-clamp-2 text-xs leading-snug break-words">{n.body}</span>
        <span className="text-muted text-[11px]">
          <When>{ago(n.createdAt)}</When>
        </span>
      </span>
      {!n.read && <span role="img" aria-label="Unread" className="bg-primary mt-1.5 size-2 shrink-0 rounded-full" />}
    </>
  );
  const cls = 'hover:bg-subtle flex w-full gap-3 rounded-[14px] px-2.5 py-2 text-left transition-colors';
  return href ? (
    <Link
      href={href}
      onClick={() => {
        onRead();
        onOpen();
      }}
      className={cls}
    >
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onRead} className={cls}>
      {body}
    </button>
  );
}

const TONES = { danger: 'bg-danger-soft text-danger', warning: 'bg-warning-soft text-warning' };

function Row({ item, onOpen }: { item: AttentionItem; onOpen: () => void }) {
  return (
    <Link href={item.href} onClick={onOpen} className="hover:bg-subtle flex min-h-14 items-center gap-3 rounded-[14px] px-2.5 py-2 transition-colors">
      <span aria-hidden className={cn('flex size-10 shrink-0 items-center justify-center rounded-[12px]', item.tone ? TONES[item.tone] : 'bg-primary-soft text-primary-ink')}>
        <item.icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold">{item.label}</span>
        {item.sub && <span className="text-muted text-xs">{item.sub}</span>}
      </span>
      <span className="text-base font-bold tabular-nums">{item.count.toLocaleString('en-IN')}</span>
    </Link>
  );
}
