'use client';

import { cn, CountBadge } from '@adsapp/ui';
import { Bell, Plus, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { LocationPill } from '@/features/location/location-pill';
import { useUserSession } from '@/lib/session';
import { ActionRow, useActionLinks } from './action-links';
import { LiveSearch } from './live-search';
import { MENU_BUTTON, MenuIcon } from './menu-icon';
import { MobileMenu } from './mobile-menu';
import { BOTTOM_NAV, isActiveWithType, type NavItem } from './nav-items';
import { type ShellCounts } from './side-nav';

const ROUND = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas';

type BarMode = 'full' | 'search' | 'hidden';

/** Below this the page counts as "at the top": the full bar shows. */
const TOP_ZONE = 64;
/** The id of a page's own search box (home); the bar leaves search to it while it shows. */
export const PAGE_SEARCH_ID = 'page-search';
/** Scroll this far one way before the bar reacts, so small jitters don't flicker it. */
const SCROLL_STEP = 8;
/**
 * Put this attribute on a page's own scroll box (the videos feed) so the bar hides and comes
 * back with that box's scrolling, as it does with the window's (18 Dec 2026). With the value
 * "full" it comes back as the full bar (menu, location, bell), not the search box.
 */
export const BAR_SCROLL_ATTR = 'data-bar-scroll';

/**
 * full at the top of the page, hidden while scrolling down, search-only
 * while scrolling back up. Also sets --mobile-bar (the bar's height now) on
 * <html>, so things pinned under the bar move up with it.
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
    // What is scrolling: the window, or a page's own scroll box marked with
    // BAR_SCROLL_ATTR (the videos feed scrolls inside its box, not the window).
    let source: Element | null = null;
    const posOf = (el: Element | null) => Math.max(0, el ? el.scrollTop : window.scrollY);
    let last = posOf(null);
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = posOf(source);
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
      // The videos feed (data-bar-scroll="full") gets the full bar back, never the search box.
      else if (dy < -SCROLL_STEP)
        setMode(source?.getAttribute(BAR_SCROLL_ATTR) === 'full' ? 'full' : 'search');
      else return; // keep measuring from the same point until the move is big enough
      last = y;
    };
    const onScroll = (e: Event) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el && !el.hasAttribute(BAR_SCROLL_ATTR)) return; // carousels, drawers, lists
      if (el !== source) {
        // Switched between the window and a scroll box: start measuring afresh.
        source = el;
        last = posOf(el);
        return;
      }
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    // Capture, because scroll events from inside a box don't bubble up to the document.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--mobile-bar', mode === 'hidden' ? '0px' : '4rem');
    return () => {
      root.style.removeProperty('--mobile-bar');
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
 */
export function MobileTopBar({ counts }: { counts: ShellCounts }) {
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
          'bg-surface sticky top-0 z-30 flex h-16 items-center gap-2 px-4 pt-[env(safe-area-inset-top)] transition-[translate,box-shadow] duration-200 ease-out motion-reduce:transition-none md:hidden',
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
          <FullBar unread={counts.unread} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />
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
      <LocationPill compact className="min-w-0 flex-1" />
      {/* The coupon wallet: the coupons this person has claimed (18 Dec 2026). Guests log in first. */}
      {signedIn ? (
        <Link href="/wallet" aria-label="My coupons" className={ROUND}>
          <TicketPercent className="size-5" aria-hidden />
        </Link>
      ) : (
        <button type="button" aria-label="My coupons" onClick={() => openLogin()} className={ROUND}>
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

/** Phone bottom navigation (U-01): Home, Events, the + menu, Scratch, Profile. */
export function BottomNav() {
  const pathname = usePathname();
  const type = useSearchParams().get('type');
  const [open, setOpen] = useState(false);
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
        className="border-line bg-surface fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {BOTTOM_NAV.slice(0, 2).map(tab)}
        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'List a business or event, and shortcuts'}
            aria-expanded={open}
            aria-controls="plus-menu"
            onClick={() => setOpen((o) => !o)}
            className={cn(
              'ring-surface flex size-14 -translate-y-3 items-center justify-center rounded-full text-white shadow-lg ring-4',
              'transition duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] active:scale-95 motion-reduce:transition-none',
              open ? 'bg-ink' : 'bg-primary',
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
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        if (item.auth && session.status !== 'authenticated') {
          e.preventDefault();
          requireLogin(() => router.push(item.href));
        }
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
                className="py-2.5"
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
