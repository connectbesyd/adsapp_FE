'use client';

import { Card, cn, CountBadge } from '@adsapp/ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLoginGate } from '@/features/auth/login-gate';
import { ShowMeAround } from '@/features/guide/show-me-around';
import { useUserSession } from '@/lib/session';
import { ActionRow, useActionLinks } from './action-links';
import { isActive, type NavItem, SIDE_NAV } from './nav-items';
import { scrollTopIfHere } from './scroll-top';

export interface ShellCounts {
  deals: number;
  unread: number;
}

/** Left column (prototype): action card (business, events, shortcuts) + navigation. */
export function SideNav({ counts, compact }: { counts: ShellCounts; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {!compact && <ActionCard />}
      <Card className={cn('flex flex-col gap-1', compact ? 'p-2' : 'p-[18px]')}>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {SIDE_NAV.map((item) => (
            <SideNavLink key={item.href} item={item} counts={counts} compact={compact} />
          ))}
          <ShowMeAround compact={compact} />
        </nav>
      </Card>
    </div>
  );
}

/** One row of the main navigation: the laptop column, the tablet rail and the phone menu. */
export function SideNavLink({
  item,
  counts,
  compact,
  onNavigate,
}: {
  item: NavItem;
  counts: ShellCounts;
  compact?: boolean;
  /** Called on every tap, before the login check (the phone menu closes itself). */
  onNavigate?: () => void;
}) {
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
      data-guide={`nav:${item.href}`}
      aria-current={active ? 'page' : undefined}
      title={compact ? item.label : undefined}
      onClick={(e) => {
        onNavigate?.();
        if (item.auth && session.status !== 'authenticated') {
          e.preventDefault();
          requireLogin(() => router.push(item.href));
        }
        scrollTopIfHere(e, item.href);
      }}
      className={cn(
        'rounded-control flex min-h-12 items-center gap-3.5 px-3.5 text-sm font-medium transition-colors',
        active ? 'bg-primary-soft text-ink' : 'text-ink hover:bg-subtle',
        compact && 'justify-center px-0',
      )}
    >
      <Icon
        className={cn('size-5 shrink-0', active && 'text-primary')}
        aria-hidden
        strokeWidth={1.75}
      />
      {!compact && <span className="flex-1">{item.label}</span>}
      {!compact && count > 0 && (
        <CountBadge count={count} tone={item.badge === 'unread' ? 'primary' : 'accent'} />
      )}
    </Link>
  );
}

/** Top card on laptops: list a business or event, then the home shortcuts. */
function ActionCard() {
  const links = useActionLinks();
  return (
    <Card className="flex flex-col gap-1 p-3">
      {links.map((link, i) => (
        <ActionRow key={link.href} link={link} featured={i === 0} />
      ))}
    </Card>
  );
}
