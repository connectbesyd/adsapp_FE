'use client';

import { Avatar, Button, cn, CountBadge, IconButton } from '@adsapp/ui';
import { Bell, ChevronDown, Search, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { LocationPill } from '@/features/location/location-pill';
import { useUserSession } from '@/lib/session';
import { Brand } from './brand';

/** Laptop and tablet header (prototype): brand, location, search, wallet, bell, account. */
export function Header({ unread }: { unread: number }) {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  const user = session.user;

  return (
    <header className="sticky top-0 z-30 hidden h-24 bg-surface md:block">
      <div className="mx-auto flex h-full max-w-[1364px] items-center gap-6 px-6">
        <Brand className="shrink-0" />
        <LocationPill className="hidden max-w-60 lg:flex" />
        <SearchBox className="mx-auto w-full max-w-[440px]" />
        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <Link
              href="/wallet"
              aria-label="Coupon wallet"
              className="flex size-11 items-center justify-center rounded-full bg-canvas hover:bg-canvas-hover"
            >
              <TicketPercent className="size-5" />
            </Link>
          ) : (
            <IconButton label="Coupon wallet" onClick={() => openLogin()}>
              <TicketPercent className="size-5" />
            </IconButton>
          )}
          <div className="relative">
            {user ? (
              <Link
                href="/notifications"
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                className="flex size-11 items-center justify-center rounded-full bg-canvas hover:bg-canvas-hover"
              >
                <Bell className="size-5" />
              </Link>
            ) : (
              <IconButton label="Notifications" onClick={() => openLogin()}>
                <Bell className="size-5" />
              </IconButton>
            )}
            <CountBadge count={unread} className="absolute -top-1 -right-1" />
          </div>
          {session.status === 'unknown' ? (
            <div className="h-11 w-32 animate-pulse rounded-full bg-canvas" />
          ) : user ? (
            <Link href="/profile" className="flex min-h-11 items-center gap-2.5 rounded-full pr-1">
              <Avatar name={user.name ?? 'You'} size="sm" />
              <span className="hidden max-w-36 truncate font-semibold xl:inline">
                {user.name ?? 'Your account'}
              </span>
              <ChevronDown className="hidden size-4 text-muted xl:block" aria-hidden />
            </Link>
          ) : (
            <Button onClick={() => openLogin()}>Log in</Button>
          )}
        </div>
      </div>
    </header>
  );
}

/** Search shops, offers and items (U-07). The API needs 2–60 characters. */
export function SearchBox({
  className,
  autoFocus,
  tone = 'onSurface',
}: {
  className?: string;
  autoFocus?: boolean;
  /** `onCanvas`: placed on the grey page, so it needs its own white fill and a visible edge (UX P0-5). */
  tone?: 'onSurface' | 'onCanvas';
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');

  function submit(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) return;
    router.push(`/search?q=${encodeURIComponent(term.slice(0, 60))}`);
  }

  return (
    <form role="search" onSubmit={submit} className={className}>
      <label className="relative block">
        <span className="sr-only">Search shops, offers or items</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={60}
          autoFocus={autoFocus}
          placeholder="Search shops, offers or items"
          className={cn(
            'h-12 w-full rounded-control pr-4 pl-12 text-[15px] placeholder:text-muted focus:bg-surface focus:ring-2 focus:ring-primary/25 focus:outline-none',
            tone === 'onCanvas' ? 'border border-line-strong bg-surface focus:border-primary' : 'bg-canvas',
          )}
        />
      </label>
    </form>
  );
}
