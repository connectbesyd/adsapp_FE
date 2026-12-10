'use client';

import { cn, CountBadge } from '@adsapp/ui';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLoginGate } from '@/features/auth/login-gate';
import { LocationPill } from '@/features/location/location-pill';
import { useUserSession } from '@/lib/session';
import { BOTTOM_NAV, isActive } from './nav-items';

/** Phone top bar: location + bell (PRD §3). */
export function MobileTopBar({ unread }: { unread: number }) {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-surface px-4 pt-[env(safe-area-inset-top)] md:hidden">
      <LocationPill compact className="min-w-0 flex-1" />
      <div className="relative">
        {session.user ? (
          <Link
            href="/notifications"
            aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
            className="flex size-11 items-center justify-center rounded-full bg-canvas"
          >
            <Bell className="size-5" />
          </Link>
        ) : (
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => openLogin()}
            className="flex size-11 items-center justify-center rounded-full bg-canvas"
          >
            <Bell className="size-5" />
          </button>
        )}
        <CountBadge count={unread} className="absolute -top-1 -right-1" />
      </div>
    </header>
  );
}

/** Phone bottom navigation (U-01). */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useUserSession();
  const { requireLogin } = useLoginGate();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {BOTTOM_NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            onClick={(e) => {
              if (item.auth && session.status !== 'authenticated') {
                e.preventDefault();
                requireLogin(() => router.push(item.href));
              }
            }}
            className={cn(
              'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
              active ? 'text-primary' : 'text-muted',
            )}
          >
            <Icon className="size-6" aria-hidden strokeWidth={active ? 2.2 : 1.75} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
