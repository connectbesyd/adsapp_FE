'use client';

import { Card, cn, CountBadge } from '@adsapp/ui';
import { ChevronRight, Store } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLoginGate } from '@/features/auth/login-gate';
import { useUserSession } from '@/lib/session';
import { isActive, type NavItem, SIDE_NAV } from './nav-items';

export interface ShellCounts {
  deals: number;
  unread: number;
}

/** Left column (prototype): "List your business" card + navigation. */
export function SideNav({ counts, compact }: { counts: ShellCounts; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      {!compact && <BusinessCard />}
      <Card className={cn('flex flex-col gap-1', compact ? 'p-2' : 'p-[18px]')}>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {SIDE_NAV.map((item) => (
            <SideNavLink key={item.href} item={item} counts={counts} compact={compact} />
          ))}
        </nav>
      </Card>
    </div>
  );
}

function SideNavLink({ item, counts, compact }: { item: NavItem; counts: ShellCounts; compact?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useUserSession();
  const { requireLogin } = useLoginGate();
  const active = isActive(pathname, item.href) && !item.href.includes('?');
  const Icon = item.icon;
  const count = item.badge ? counts[item.badge] : 0;

  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={compact ? item.label : undefined}
      onClick={(e) => {
        if (item.auth && session.status !== 'authenticated') {
          e.preventDefault();
          requireLogin(() => router.push(item.href));
        }
      }}
      className={cn(
        'flex min-h-12 items-center gap-3.5 rounded-control px-3.5 text-[16px] font-medium transition-colors',
        active ? 'bg-primary-soft text-ink' : 'text-ink hover:bg-subtle',
        compact && 'justify-center px-0',
      )}
    >
      <Icon className={cn('size-5 shrink-0', active && 'text-primary')} aria-hidden strokeWidth={1.75} />
      {!compact && <span className="flex-1">{item.label}</span>}
      {!compact && count > 0 && (
        <CountBadge count={count} tone={item.badge === 'unread' ? 'primary' : 'accent'} />
      )}
    </Link>
  );
}

function BusinessCard() {
  const session = useUserSession();
  const owner = session.user?.role === 'owner';
  return (
    <Card className="p-[18px]">
      <Link
        href="/business"
        className="flex items-center gap-3 rounded-control bg-primary px-3 py-3 text-white hover:bg-primary-hover"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-white/20">
          <Store className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-semibold whitespace-nowrap">List your business</span>
          <span className="text-sm text-white/85">Free to start · 2 min</span>
        </span>
        <ChevronRight className="size-4 shrink-0" aria-hidden />
      </Link>
      <Link
        href={owner ? '/shop' : '/shop/login'}
        className="mt-2 flex min-h-11 items-center justify-center rounded-control px-3 text-sm font-semibold text-primary-ink hover:bg-subtle"
      >
        {owner ? 'Open my shop dashboard' : 'Already listed? Log in'}
      </Link>
    </Card>
  );
}
