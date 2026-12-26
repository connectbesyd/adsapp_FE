'use client';

import { Card, cn, CountBadge, MENU_BUTTON, MenuIcon, SearchInput } from '@adsapp/ui';
import { Ellipsis, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useCallback, useState } from 'react';
import { Flag, LifeBuoy } from '@/components/icons';
import { lookupStore } from '@/lib/lookup-store';
import { AccountMenu, type AdminPerson } from './shell/account-menu';
import { AdminMenu } from './shell/admin-menu';
import { AdminBrand } from './shell/brand';
import { type AdminCounts, BOTTOM_TABS, isActive, NAV_GROUPS, NavList, scrollTopIfHere } from './shell/nav';

export type { AdminCounts };

const ROUND = 'bg-canvas hover:bg-canvas-hover relative flex size-11 shrink-0 items-center justify-center rounded-full transition-colors';

/**
 * The panel's frame, built like the user app (27 Dec 2026): on laptops a white bar on top (logo,
 * look-up, reports, tickets, account) and the menu in a white card on the left; on phones and
 * tablets a top bar with the menu drawer, and tabs at the bottom.
 */
export function AdminShell({
  role,
  name,
  email,
  counts,
  onLogout,
  children,
}: AdminPerson & {
  counts: AdminCounts;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const moreActive = !BOTTOM_TABS.some((i) => isActive(pathname, i.href)) && NAV_GROUPS.some((g) => g.items.some((i) => isActive(pathname, i.href)));

  return (
    // The bottom bar is 4rem plus the home-indicator inset (viewport-fit=cover), so the page clears both.
    <div data-shell="" className="min-h-dvh pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <header className="bg-surface sticky top-0 z-30 hidden h-20 lg:block">
        <div className="mx-auto flex h-full max-w-[1440px] items-center gap-6 px-6">
          <AdminBrand className="w-[236px]" />
          {/* The Look-up page has its own, bigger box. */}
          {pathname !== '/lookup' && <QuickLookup className="w-full max-w-[440px]" />}
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <Link href="/moderation" aria-label={`Reports, ${counts.reports} open`} title="Reports" className={ROUND}>
              <Flag className="size-5" />
              <CountBadge count={counts.reports} className="absolute -top-1 -right-1" />
            </Link>
            <Link href="/tickets" aria-label={`Tickets, ${counts.tickets} unassigned`} title="Tickets" className={ROUND}>
              <LifeBuoy className="size-5" />
              <CountBadge count={counts.tickets} tone="primary" className="absolute -top-1 -right-1" />
            </Link>
            <AccountMenu role={role} name={name} email={email} onLogout={onLogout} />
          </div>
        </div>
      </header>

      <AdminMenu open={menuOpen} onClose={closeMenu} person={{ role, name, email }} counts={counts} onLogout={onLogout} />
      {/* Keeps scrolled content from showing behind the phone's status bar where the top bar is away. */}
      <div aria-hidden className="bg-surface pointer-events-none fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] lg:hidden" />
      <header
        data-app-bar=""
        className="bg-surface sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-3 px-4 pt-[env(safe-area-inset-top)] lg:hidden"
      >
        <button
          type="button"
          aria-label="Menu"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls="admin-menu"
          onClick={() => setMenuOpen(true)}
          className={cn(MENU_BUTTON, 'active:bg-canvas-hover -ml-1 transition-colors')}
        >
          <MenuIcon />
        </button>
        <AdminBrand />
        <Link href="/lookup" aria-label="Look up an order, coupon or person" className={cn(ROUND, 'ml-auto')}>
          <Search className="size-5" aria-hidden />
        </Link>
      </header>

      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)] px-3 pt-3 sm:px-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6 lg:px-6 lg:pt-5">
        <aside className="hidden lg:block">
          {/* Scrolls with the wheel or touch, without a visible scrollbar. */}
          <div className="sticky top-[100px] max-h-[calc(100dvh-100px)] scrollbar-none overflow-y-auto pb-6">
            <Card className="p-3">
              <NavList role={role} counts={counts} />
            </Card>
          </div>
        </aside>
        <main id="main" className="min-w-0 pb-8">
          {children}
        </main>
      </div>

      <nav aria-label="Main" className="border-line bg-surface fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
        {BOTTOM_TABS.map((i) => {
          const on = isActive(pathname, i.href);
          return (
            <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined} onClick={(e) => scrollTopIfHere(e, i.href)} className={cn(TAB, on ? 'text-primary-ink' : 'text-muted')}>
              <span className={cn(PILL, on && 'bg-primary-soft')}>
                <i.icon className="size-6" aria-hidden />
              </span>
              {i.label}
              {i.badge && <CountBadge count={counts[i.badge]} tone={i.badge === 'reports' ? 'accent' : 'primary'} className="absolute top-1.5 left-1/2 ml-2" />}
            </Link>
          );
        })}
        <button type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="admin-menu" className={cn(TAB, moreActive ? 'text-primary-ink' : 'text-muted')}>
          <span className={cn(PILL, moreActive && 'bg-primary-soft')}>
            <Ellipsis className="size-6" aria-hidden />
          </span>
          More
          <CountBadge count={counts.approvals} tone="primary" className="absolute top-1.5 left-1/2 ml-2" />
        </button>
      </nav>
    </div>
  );
}

const TAB = 'relative flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold whitespace-nowrap';
/** A pill behind the active icon as well as the colour. */
const PILL = 'flex h-8 items-center rounded-full px-4';

/** The header's search box: opens Look-up with what was typed. */
function QuickLookup({ className }: { className?: string }) {
  const router = useRouter();
  const [value, setValue] = useState('');
  return (
    <form
      role="search"
      className={className}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        const q = value.trim();
        if (!q) return;
        lookupStore.set(q);
        setValue('');
        router.push('/lookup');
      }}
    >
      <SearchInput aria-label="Look up an order, coupon or person" placeholder="Order number, coupon code, phone or email" maxLength={64} value={value} onChange={(e) => setValue(e.target.value)} onClear={() => setValue('')} />
    </form>
  );
}
