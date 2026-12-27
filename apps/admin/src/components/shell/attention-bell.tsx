'use client';

import { type AdminOverview } from '@adsapp/shared';
import { cn, CountBadge } from '@adsapp/ui';
import Link from 'next/link';
import { BadgeCheck, Bell } from '@/components/icons';
import { type AttentionItem, attentionItems } from '@/lib/attention';
import { useDropdown } from './use-dropdown';

/**
 * The header bell (27 Dec 2026): how much waits for the team, and under it what, each opening its
 * page. Same look as the user app's bell. Nothing to mark as read: a line goes away once it is
 * handled. The numbers are the overview's, read again every minute.
 */
export function AttentionBell({ data, failed }: { /** Undefined: not loaded yet. */ data: AdminOverview | undefined; failed: boolean }) {
  const { open, setOpen, box, button, panelId } = useDropdown();
  const waiting = data ? attentionItems(data).filter((i) => i.count > 0) : [];
  const total = waiting.reduce((sum, i) => sum + i.count, 0);

  return (
    <div ref={box} className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-label={`Notifications${total ? `, ${total.toLocaleString('en-IN')} waiting` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn('relative flex size-11 items-center justify-center rounded-full transition-colors', open ? 'bg-primary-soft text-primary-ink' : 'bg-canvas hover:bg-canvas-hover')}
      >
        <Bell className="size-5" aria-hidden />
        <CountBadge count={total} className="absolute -top-1 -right-1" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="border-line bg-surface text-ink animate-fade-in absolute top-[calc(100%+10px)] right-0 z-50 flex w-[min(340px,calc(100vw-2rem))] flex-col rounded-[22px] border p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28),0_2px_8px_rgba(15,23,42,0.06)]"
        >
          <h2 className="px-2.5 pt-1.5 pb-2 font-bold">Needs attention</h2>
          {!data ? (
            <p className="text-muted px-4 py-6 text-center text-sm">{failed ? 'Couldn’t load your notifications. Trying again in a minute.' : 'Loading…'}</p>
          ) : waiting.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
              <span className="bg-primary-soft text-primary-ink flex size-11 items-center justify-center rounded-full">
                <BadgeCheck className="size-5" aria-hidden />
              </span>
              <p className="font-semibold">All done</p>
              <p className="text-muted text-sm">New reports, approvals, tickets and failed payments show here.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {waiting.map((i) => (
                <li key={i.href}>
                  <Row item={i} onOpen={() => setOpen(false)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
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
