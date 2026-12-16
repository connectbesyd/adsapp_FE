'use client';

import { Avatar, Button, IconButton } from '@adsapp/ui';
import { Bell, ChevronDown, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLoginGate } from '@/features/auth/login-gate';
import { LocationPill } from '@/features/location/location-pill';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { useUserSession } from '@/lib/session';
import { Brand } from './brand';
import { LiveSearch } from './live-search';

/** Laptop and tablet header (prototype): brand, location, search, wallet, bell (drop-down), account. */
export function Header({ unread }: { unread: number }) {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  const user = session.user;
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <header className="bg-surface sticky top-0 z-30 hidden h-24 md:block">
      <div className="mx-auto flex h-full max-w-[1364px] items-center gap-6 px-6">
        <Brand className="shrink-0" />
        <LocationPill className="hidden max-w-60 lg:flex" />
        <LiveSearch
          key={pathname === '/search' ? params.get('q') : 'search'}
          className="mx-auto w-full max-w-[440px]"
          defaultValue={pathname === '/search' ? (params.get('q') ?? '') : ''}
        />
        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <Link
              href="/wallet"
              aria-label="Coupon wallet"
              className="bg-canvas hover:bg-canvas-hover flex size-11 items-center justify-center rounded-full"
            >
              <TicketPercent className="size-5" />
            </Link>
          ) : (
            <IconButton label="Coupon wallet" onClick={() => openLogin()}>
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
            <Link href="/profile" className="flex min-h-11 items-center gap-2.5 rounded-full pr-1">
              <Avatar name={user.name ?? 'You'} size="sm" />
              <span className="hidden max-w-36 truncate font-semibold xl:inline">
                {user.name ?? 'Your account'}
              </span>
              <ChevronDown className="text-muted hidden size-4 xl:block" aria-hidden />
            </Link>
          ) : (
            <Button onClick={() => openLogin()}>Log in</Button>
          )}
        </div>
      </div>
    </header>
  );
}
