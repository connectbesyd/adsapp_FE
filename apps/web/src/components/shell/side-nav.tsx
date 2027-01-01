'use client';

import { Card, cn, CountBadge } from '@adsapp/ui';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { ShowMeAround } from '@/features/guide/show-me-around';
import { useUserSession } from '@/lib/session';
import { ActionRow, currentAction, useActionLinks } from './action-links';
import { isActiveWithType, type NavItem, SIDE_NAV } from './nav-items';
import { scrollTopIfHere } from './scroll-top';

export interface ShellCounts {
  deals: number;
  unread: number;
}

/** Left column (prototype): action card (business, events, shortcuts) + navigation. */
export function SideNav({ counts, compact }: { counts: ShellCounts; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {!compact && (
        // Prerendered pages don't know the address's filters yet (see SideNavLinks).
        <Suspense fallback={<ActionCard query={NO_QUERY} />}>
          <ActionCardByQuery />
        </Suspense>
      )}
      <Card className={cn('flex flex-col gap-1', compact ? 'p-2' : 'p-[18px]')}>
        <nav aria-label="Main" className="flex flex-col gap-1">
          <SideNavLinks counts={counts} compact={compact} underActions={!compact} />
          <ShowMeAround compact={compact} />
        </nav>
      </Card>
    </div>
  );
}

const NO_QUERY = new URLSearchParams();

interface LinksProps {
  counts: ShellCounts;
  compact?: boolean;
  /** Below the action card: while one of its rows is the open page, none is selected here too. */
  underActions?: boolean;
  /** Called on every tap, before the login check (the phone menu closes itself). */
  onNavigate?: () => void;
}

/**
 * The rows of the main navigation: the laptop column, the tablet rail and the phone menu.
 * Scratch cards and Special offers are Home with a filter, told apart by ?type= in the address.
 * Prerendered pages don't know it yet, so there the rows show as if there were none.
 */
export function SideNavLinks(props: LinksProps) {
  return (
    <Suspense fallback={<Links {...props} query={NO_QUERY} />}>
      <LinksByQuery {...props} />
    </Suspense>
  );
}

function LinksByQuery(props: LinksProps) {
  return <Links {...props} query={useSearchParams()} />;
}

function Links({ query, underActions, ...props }: LinksProps & { query: URLSearchParams }) {
  const pathname = usePathname();
  const actions = useActionLinks();
  const above = underActions && !!currentAction(actions, pathname, query);
  return SIDE_NAV.map((item) => (
    <SideNavLink
      key={item.href}
      item={item}
      active={!above && isActiveWithType(pathname, query.get('type'), item.href)}
      {...props}
    />
  ));
}

function SideNavLink({
  item,
  active,
  counts,
  compact,
  onNavigate,
}: Omit<LinksProps, 'underActions'> & { item: NavItem; active: boolean }) {
  const router = useRouter();
  const session = useUserSession();
  const { requireLogin } = useLoginGate();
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

function ActionCardByQuery() {
  return <ActionCard query={useSearchParams()} />;
}

/**
 * Top card on laptops: list a business or event, then the home shortcuts. The one whose page is
 * open is blue (owner, 30 Dec 2026); on any other page that is the first, List your business.
 */
function ActionCard({ query }: { query: URLSearchParams }) {
  const links = useActionLinks();
  const current = currentAction(links, usePathname(), query);
  return (
    <Card className="flex flex-col gap-1 p-3">
      {links.map((link) => (
        <ActionRow
          key={link.href}
          link={link}
          featured={link === (current ?? links[0])}
          aria-current={link === current ? 'page' : undefined}
          onClick={(e) => scrollTopIfHere(e, link.href)}
        />
      ))}
    </Card>
  );
}
