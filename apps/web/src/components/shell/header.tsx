'use client';

import { Button, IconButton } from '@adsapp/ui';
import { Bell, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLoginGate } from '@/features/auth/login-gate';
import { LocationPill } from '@/features/location/location-pill';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { useUserSession } from '@/lib/session';
import { AccountMenu } from './account-menu';
import { Brand } from './brand';
import { LiveSearch } from './live-search';

/** Laptop and tablet header (prototype): brand, location (home feed only), search, wallet, bell (drop-down), account. */
export function Header({ unread }: { unread: number }) {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  const user = session.user;
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <header className="bg-surface sticky top-0 z-30 hidden h-24 md:block">
      {/* Two equal sides, so the search sits in the middle of the page at a modest width, with the
          location beside the logo (owner, 31 Dec 2026). A side grows if what is in it needs more. */}
      <div className="mx-auto grid h-full max-w-[1364px] grid-cols-[1fr_minmax(0,400px)_1fr] items-center gap-6 px-6 lg:grid-cols-[1fr_minmax(0,320px)_1fr] xl:grid-cols-[1fr_minmax(0,400px)_1fr]">
        <div className="flex items-center gap-5">
          <Brand className="shrink-0" />
          {pathname === '/' && <LocationPill className="hidden max-w-48 lg:flex xl:max-w-60" />}
        </div>
        <LiveSearch
          key={pathname === '/search' ? params.get('q') : 'search'}
          defaultValue={pathname === '/search' ? (params.get('q') ?? '') : ''}
        />
        <div className="flex items-center justify-end gap-3">
          {user ? (
            <Link
              href="/wallet"
              aria-label="Coupon wallet"
              data-guide="wallet"
              className="bg-canvas hover:bg-canvas-hover flex size-11 items-center justify-center rounded-full"
            >
              <TicketPercent className="size-5" />
            </Link>
          ) : (
            <IconButton label="Coupon wallet" data-guide="wallet" onClick={() => openLogin()}>
              <TicketPercent className="size-5" />
            </IconButton>
          )}
          {user ? (
            // A drop-down with the latest few, then "See all notifications" (16 Dec 2026).
            <NotificationsMenu unread={unread} />
          ) : (
            <IconButton label="Notifications" onClick={() => openLogin()}>
              <Bell className="size-5" />
            </IconButton>
          )}
          {session.status === 'unknown' ? (
            <div className="bg-canvas h-11 w-32 animate-pulse rounded-full" />
          ) : user ? (
            <AccountMenu />
          ) : (
            <Button data-guide="account" onClick={() => openLogin()}>
              Log in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
