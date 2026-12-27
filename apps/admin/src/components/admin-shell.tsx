'use client';

import { type AdminOverview } from '@adsapp/shared';
import { cn, MENU_BUTTON, MenuIcon, SearchInput } from '@adsapp/ui';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useCallback, useState } from 'react';
import { lookupStore } from '@/lib/lookup-store';
import { AccountMenu, type AdminPerson } from './shell/account-menu';
import { AdminMenu } from './shell/admin-menu';
import { AttentionBell } from './shell/attention-bell';
import { AdminBrand } from './shell/brand';
import { type AdminCounts, NavList } from './shell/nav';

export type { AdminCounts };

/**
 * The panel's own frame (owner, 27 Dec 2026): it shares the user app's look, not its layout, and the
 * content gets every pixel of the screen. Laptops: the menu is fixed to the left edge, full height,
 * with a slim bar (look-up, notifications, account) over the content. Phones and tablets: a top bar
 * whose button opens the same menu as a drawer.
 */
export function AdminShell({
  role,
  name,
  email,
  counts,
  overview,
  overviewFailed,
  onLogout,
  children,
}: AdminPerson & {
  counts: AdminCounts;
  /** For the bell. */
  overview: AdminOverview | undefined;
  overviewFailed: boolean;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const bell = <AttentionBell data={overview} failed={overviewFailed} />;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-line bg-surface hidden border-r lg:block">
        <div className="sticky top-0 flex h-dvh flex-col">
          <AdminBrand className="h-16 px-5" />
          {/* Scrolls with the wheel or touch, without a visible scrollbar. */}
          <div className="min-h-0 flex-1 scrollbar-none overflow-y-auto px-3 pt-2 pb-5">
            <NavList role={role} counts={counts} />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="border-line bg-surface sticky top-0 z-30 hidden h-16 items-center gap-6 border-b px-6 lg:flex">
          {/* The Look-up page has its own, bigger box. */}
          {pathname !== '/lookup' && <QuickLookup className="w-full max-w-[440px]" />}
          <div className="ml-auto flex shrink-0 items-center gap-3">
            {bell}
            <AccountMenu role={role} name={name} email={email} onLogout={onLogout} />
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
          {/* The narrowest phones have no room for the "Admin" label. */}
          <AdminBrand className="max-[384px]:[&>:last-child]:hidden" />
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              href="/lookup"
              aria-label="Look up an order, coupon or person"
              className="bg-canvas hover:bg-canvas-hover flex size-11 shrink-0 items-center justify-center rounded-full transition-colors"
            >
              <Search className="size-5" aria-hidden />
            </Link>
            {bell}
          </div>
        </header>

        <main id="main" className="px-3 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-4 lg:px-6 lg:pt-5">
          {children}
        </main>
      </div>
    </div>
  );
}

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
