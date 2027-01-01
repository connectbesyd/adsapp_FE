'use client';

import { cn, CountBadge } from '@adsapp/ui';
import { Plus } from 'lucide-react';
import { Bell, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { useGuide } from '@/features/guide/guide-store';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { LocationPill } from '@/features/location/location-pill';
import { useUserSession } from '@/lib/session';
import { ActionRow, useActionLinks } from './action-links';
import { Brand } from './brand';
import { LiveSearch } from './live-search';
import { MENU_BUTTON, MenuIcon } from './menu-icon';
import { MobileMenu } from './mobile-menu';
import { BOTTOM_NAV, isActiveWithType, type NavItem } from './nav-items';
import { scrollTopIfHere } from './scroll-top';
import { type ShellCounts } from './side-nav';
import { useBottomBarHidden } from './use-bottom-bar';

const ROUND = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas';

type BarMode = 'full' | 'search' | 'hidden';

/** Below this the page counts as "at the top": the full bar shows. */
const TOP_ZONE = 64;
/** The id of a page's own search box (home); the bar leaves search to it while it shows. */
export const PAGE_SEARCH_ID = 'page-search';
/** Scroll this far one way before the bar reacts, so small jitters don't flicker it. */
const SCROLL_STEP = 8;
/**
 * full at the top of the page, hidden while scrolling down, search-only
 * while scrolling back up. Also marks <html data-top-bar="hidden">, so things
 * pinned under the bar (.follows-top-bar, globals.css) move up with it. An
 * attribute, not a variable on <html>: every element inherits a variable, so
 * changing one restyled the whole page (75-200 ms on a phone, 23 Dec 2026).
 */
function useBarMode(locked: boolean): BarMode {
  const [mode, setMode] = useState<BarMode>('full');
  const pathname = usePathname();
  // While someone is typing a search the bar stays as it is.
  const lockedRef = useRef(locked);
  useEffect(() => {
    lockedRef.current = locked;
  }, [locked]);

  useEffect(() => {
    const pos = () => Math.max(0, window.scrollY);
    let last = pos();
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = pos();
      const dy = y - last;
      if (lockedRef.current) {
        last = y;
        return;
      }
      // A page with its own search box (home) keeps the full bar while that box is still in
      // view, so there are never two search bars on screen (17 Dec 2026).
      const pageSearch = document.getElementById(PAGE_SEARCH_ID);
      const pageSearchVisible = !!pageSearch && pageSearch.getBoundingClientRect().bottom > 64;
      if (y <= TOP_ZONE || pageSearchVisible) setMode('full');
      else if (dy > SCROLL_STEP) setMode('hidden');
      else if (dy < -SCROLL_STEP) setMode('search');
      else return; // keep measuring from the same point until the move is big enough
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    if (mode !== 'hidden') return;
    root.dataset.topBar = 'hidden';
    return () => {
      delete root.dataset.topBar;
    };
  }, [mode]);

  return mode;
}

/**
 * Phone top bar (PRD §3). At the top of a page: menu (the sidebar as a
 * drawer, mobile-menu.tsx) + location + coupon wallet + bell with its notifications drop-down
 * (Profile is in the bottom bar; search sits on the page). It slides away while scrolling down and comes back as a
 * search box only while scrolling up. Search happens right here: matches
 * drop down under the box.
 * The location shows on the home feed only; other pages show the logo there (23 Dec 2026).
 */
export function MobileTopBar({
  counts,
  onMenuOpen,
}: {
  counts: ShellCounts;
  /** The menu opened: its badges are only counted then. */
  onMenuOpen?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  /** The search drop-down is open. */
  const [dropdown, setDropdown] = useState(false);
  const mode = useBarMode(dropdown);

  const showSearch = mode !== 'full';
  return (
    <>
      <MobileMenu open={menuOpen} onClose={closeMenu} counts={counts} />
      <header
        data-app-bar
        inert={mode === 'hidden'}
        className={cn(
          'bg-surface sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-2 px-4 pt-[env(safe-area-inset-top)] transition-[translate,box-shadow] duration-200 ease-out motion-reduce:transition-none md:hidden',
          mode === 'hidden' && '-translate-y-full',
          // Above the home page's pinned chips (z-30) so the drop-down isn't covered.
          // Same for the notifications drop-down (a role=dialog panel inside the header).
          dropdown && 'z-40',
          'has-[[role=dialog]]:z-40',
          mode === 'search' && 'shadow-[0_6px_12px_-10px_rgb(0_0_0/0.35)]',
        )}
      >
        {showSearch ? (
          <LiveSearch className="min-w-0 flex-1" hints onOpenChange={setDropdown} />
        ) : (
          <FullBar
            unread={counts.unread}
            menuOpen={menuOpen}
            onMenu={() => {
              onMenuOpen?.();
              setMenuOpen(true);
            }}
          />
        )}
      </header>
    </>
  );
}

function FullBar({
  unread,
  menuOpen,
  onMenu,
}: {
  unread: number;
  menuOpen: boolean;
  onMenu: () => void;
}) {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  const signedIn = !!session.user;
  const home = usePathname() === '/';
  return (
    <>
      <button
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
        onClick={onMenu}
        className={cn(MENU_BUTTON, 'active:bg-canvas-hover -ml-1 transition-colors')}
      >
        {/* Three lines here; the drawer's copy of this button turns them into an arrow. */}
        <MenuIcon />
      </button>
      {home ? (
        <LocationPill compact className="min-w-0 flex-1" />
      ) : (
        <div className="flex min-w-0 flex-1">
          <Brand small />
        </div>
      )}
      {/* The coupon wallet: the coupons this person has claimed (18 Dec 2026). Guests log in first. */}
      {signedIn ? (
        <Link href="/wallet" aria-label="My coupons" data-guide="wallet" className={ROUND}>
          <TicketPercent className="size-5" aria-hidden />
        </Link>
      ) : (
        <button
          type="button"
          aria-label="My coupons"
          data-guide="wallet"
          onClick={() => openLogin()}
          className={ROUND}
        >
          <TicketPercent className="size-5" aria-hidden />
        </button>
      )}
      {signedIn ? (
        <NotificationsMenu unread={unread} />
      ) : (
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => openLogin()}
            className={ROUND}
          >
            <Bell className="size-5" />
          </button>
          <CountBadge count={unread} className="absolute -top-1 -right-1" />
        </div>
      )}
    </>
  );
}

/**
 * Phone bottom navigation (U-01): Home, Events, the + menu, Scratch, Profile. Slides away while
 * scrolling down, back while scrolling up (23 Dec 2026).
 */
export function BottomNav() {
  const pathname = usePathname();
  const type = useSearchParams().get('type');
  const [opened, setOpen] = useState(false);
  // The mascot's guide opens the menu too, to point at what is in it.
  const open = useGuide().menu || opened;
  const hidden = useBottomBarHidden() && !open;
  const tab = (item: NavItem) => (
    <Tab
      key={item.href}
      item={item}
      active={!open && isActiveWithType(pathname, type, item.href)}
    />
  );

  return (
    <>
      <PlusMenu open={open} onClose={() => setOpen(false)} />
      <nav
        aria-label="Main"
        inert={hidden}
        className={cn(
          'border-line bg-surface fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] transition-[translate] duration-200 ease-out motion-reduce:transition-none md:hidden',
          // Its own height and the part of the + button above it.
          hidden && 'translate-y-[calc(100%+1.25rem)]',
        )}
      >
        {BOTTOM_NAV.slice(0, 2).map(tab)}
        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'List a business or event, and shortcuts'}
            aria-expanded={open}
            aria-controls="plus-menu"
            data-guide="plus"
            onClick={() => setOpen((o) => !o)}
            className={cn(
              'ring-surface flex size-14 -translate-y-3 items-center justify-center rounded-full shadow-lg ring-4',
              'transition duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] active:scale-95 motion-reduce:transition-none',
              open ? 'bg-ink text-surface' : 'bg-primary text-white',
            )}
          >
            <Plus
              className={cn(
                'size-7 transition-transform duration-300 motion-reduce:transition-none',
                open && 'rotate-[135deg]',
              )}
              aria-hidden
              strokeWidth={2.25}
            />
          </button>
        </div>
        {BOTTOM_NAV.slice(2).map(tab)}
      </nav>
    </>
  );
}

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const router = useRouter();
  const session = useUserSession();
  const { requireLogin } = useLoginGate();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      data-guide={`tab:${item.href}`}
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        if (item.auth && session.status !== 'authenticated') {
          e.preventDefault();
          requireLogin(() => router.push(item.href));
        }
        scrollTopIfHere(e, item.href);
      }}
      className={cn(
        'flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold whitespace-nowrap',
        active ? 'text-primary-ink' : 'text-muted',
      )}
    >
      {/* A pill behind the active icon as well as the colour (UX P2-2). */}
      <span className={cn('flex h-8 items-center rounded-full px-4', active && 'bg-primary-soft')}>
        <Icon className="size-6" aria-hidden strokeWidth={active ? 2.2 : 1.75} />
      </span>
      {item.label}
    </Link>
  );
}

/**
 * The + button's menu: a card that rises above the bar, rows following one
 * after another. Stays mounted so closing animates too; `inert` when shut.
 */
function PlusMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const links = useActionLinks();
  const pathname = usePathname();
  const titleId = useId();
  const first = useRef<HTMLAnchorElement>(null);
  const opener = useRef<Element | null>(null);

  // Close on navigation.
  useEffect(() => onClose(), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    first.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <div className="md:hidden" inert={!open}>
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <div
        id="plus-menu"
        role="dialog"
        aria-labelledby={titleId}
        className={cn(
          'bg-surface fixed inset-x-3 z-50 origin-bottom rounded-[20px] p-3 shadow-2xl',
          'bottom-[calc(5rem+env(safe-area-inset-bottom))]',
          'transition duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none',
          open
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-6 scale-95 opacity-0',
        )}
      >
        <h2 id={titleId} className="sr-only">
          List a business or event, and shortcuts
        </h2>
        <ul className="flex flex-col gap-1">
          {links.map((link, i) => (
            <li
              key={link.href}
              // Rows rise one after another on open; all leave together on close.
              style={{ transitionDelay: open ? `${60 + i * 45}ms` : '0ms' }}
              className={cn(
                'transition duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none',
                open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
              )}
            >
              <ActionRow
                ref={i === 0 ? first : undefined}
                link={link}
                featured={i === 0}
                onClick={onClose}
                // Shut, the menu is still on the page: don't download its screens until it opens.
                prefetch={open ? null : false}
                className="py-2.5"
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
