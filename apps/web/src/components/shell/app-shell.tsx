'use client';

import { cn } from '@adsapp/ui';
import { usePathname } from 'next/navigation';
import { type ReactNode, Suspense, useState } from 'react';
import { PageBarContext } from '@/components/page-header';
import { BookingRail } from '@/features/appointments/booking-rail';
import { GuideHost } from '@/features/guide/guide-host';
import { ShopRail } from '@/features/shop-page/shop-rail';
import { useBrowseLocation } from '@/lib/location';
import { LG, useMediaQuery, XL } from '@/lib/media-query';
import { useUserSession } from '@/lib/session';
import { useUnreadCount } from '@/queries/account';
import { useShopList } from '@/queries/browse';
import { CouponsRail } from './coupons-rail';
import { Header } from './header';
import { EventsRail } from './events-rail';
import { BottomNav, MobileTopBar } from './mobile-bars';
import { PullToRefresh } from './pull-to-refresh';
import { ShopsRail } from './premium-rail';
import { RailColumn } from './rail-column';
import { NearbyRail } from './right-rail';
import { SideNav } from './side-nav';

/**
 * End-user layout (PRD §3): phone = top bar + bottom nav; tablet = header +
 * icon rail; laptop = prototype's three columns.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useUserSession();
  const { location, radiusKm } = useBrowseLocation();
  // Phones never show the side columns, so they don't ask for what is in them: nearby shops load
  // on laptops, or once the phone's menu (with its "deals" badge) is opened.
  const laptop = useMediaQuery(LG);
  const threeColumns = useMediaQuery(XL);
  const [menuOpened, setMenuOpened] = useState(false);
  const nearby = useShopList(laptop || menuOpened ? location : null, radiusKm, {});
  const unread = useUnreadCount();
  const shops = nearby.data?.pages[0]?.items ?? [];
  const pathname = usePathname();
  // The right column is for the feed (Home) only (27 Dec 2026): nearby shops and events. The shop
  // page (/s/<slug>) has its own, about that shop only. Book a token and Order online (both
  // /shops) suggest Premium shops (29 Dec 2026), when there are any. A shop's booking pages show
  // its other doctors, or other shops to book at; the coupon wallet and plain "Shops near you" the
  // nearest coupons (all 30 Dec 2026). Every other page has none.
  const shopSlug = pathname.match(/^\/s\/([^/]+)\/?$/)?.[1];
  const booking = pathname.match(/^\/s\/([^/]+)\/book(?:\/([^/]+))?\/?$/);
  const hasRail = pathname === '/' || !!shopSlug;
  // My account (/profile/…) uses the whole width (16 Dec 2026), and so does an offer or coupon page
  // (/s/<slug>/offers/<id>). Other pages keep the feed's width, centred, instead of stretching.
  const wide = /^\/profile(\/|$)/.test(pathname) || /^\/s\/[^/]+\/offers\/[^/]+/.test(pathname);
  // The profile page itself has its own menu on the left, so the app's side menu is hidden.
  const profileHome = pathname === '/profile';
  const videoPlayer =
    pathname === '/videos' ||
    (/^\/videos\/[^/]+\/?$/.test(pathname) && !/^\/videos\/(mine|new)\/?$/.test(pathname));

  const counts = {
    // Live offers in the nearest shops (first page): a lower bound, shown as the prototype's badge.
    deals: shops.reduce((n, s) => n + s.liveOffers, 0),
    unread: session.status === 'authenticated' ? (unread.data?.unreadCount ?? 0) : 0,
  };

  return (
    // The bottom nav is 4rem plus the home-indicator inset (viewport-fit=cover), so the page clears both.
    <div data-shell="" className="min-h-dvh pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
      <Suspense>
        <Header unread={counts.unread} />
      </Suspense>
      {/* Keeps scrolled content from showing behind the phone's status bar while the top bar is away. */}
      {!videoPlayer && (
        <div
          aria-hidden
          className="bg-surface pointer-events-none fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] md:hidden"
        />
      )}
      {/* The video player fills the phone screen, with no top bar (23 Dec 2026). */}
      {!videoPlayer && <MobileTopBar counts={counts} onMenuOpen={() => setMenuOpened(true)} />}
      <div
        className={cn(
          'mx-auto grid max-w-[1364px] gap-8 px-3 pt-3 sm:px-4 sm:pt-0 md:grid-cols-[72px_minmax(0,1fr)] md:px-6 md:pt-2.5 lg:grid-cols-[260px_minmax(0,1fr)]',
          profileHome
            ? 'grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)]'
            : hasRail
              ? 'xl:grid-cols-[275px_minmax(0,1fr)_322px]'
              : 'xl:grid-cols-[275px_minmax(0,1fr)] xl:has-[>[data-rail]]:grid-cols-[275px_minmax(0,1fr)_322px]',
        )}
      >
        <aside className={cn('hidden md:block', profileHome && 'md:hidden')}>
          <div className="sticky top-[106px] lg:hidden">
            <SideNav counts={counts} compact />
          </div>
          {/* Scrolls with the wheel or touch, without a visible scrollbar. */}
          <div className="sticky top-[106px] hidden max-h-[calc(100dvh-106px)] scrollbar-none overflow-y-auto pb-6 lg:block">
            <SideNav counts={counts} />
          </div>
        </aside>
        {/* Never wider than the laptop's middle column (655 px), like the big feeds (Facebook ~680,
            LinkedIn 555): on tablets and small laptops the page sits centred instead of
            stretching posters across the screen. My account and offer pages use it all, and so does
            a view that marks itself `data-wide` (the cart, with its summary on the right). */}
        <main
          id="main"
          className={cn(
            'min-w-0 pb-8',
            !wide && 'w-full max-w-[655px] justify-self-center has-[[data-wide]]:max-w-none',
          )}
        >
          <PageBarContext.Provider value>{children}</PageBarContext.Provider>
        </main>
        {hasRail && (
          <RailColumn>
            {!threeColumns ? null : shopSlug ? (
              <ShopRail slug={decodeURIComponent(shopSlug)} />
            ) : (
              <>
                <NearbyRail shops={location ? shops : []} />
                <EventsRail />
              </>
            )}
          </RailColumn>
        )}
        {booking && threeColumns && (
          <BookingRail slug={decodeURIComponent(booking[1]!)} queueId={booking[2] ?? null} />
        )}
        {pathname === '/wallet' && threeColumns && <CouponsRail />}
        {pathname === '/shops' && threeColumns && (
          <Suspense>
            <ShopsRail />
          </Suspense>
        )}
      </div>
      <PullToRefresh />
      {/* Reads ?type= to tell Scratch cards and Offers from Home. */}
      <Suspense>
        <BottomNav />
      </Suspense>
      <GuideHost />
    </div>
  );
}
