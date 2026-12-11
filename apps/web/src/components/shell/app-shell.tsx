'use client';

import { type ReactNode, Suspense } from 'react';
import { useBrowseLocation } from '@/lib/location';
import { useUserSession } from '@/lib/session';
import { useFollowing, useUnreadCount } from '@/queries/account';
import { useFollow } from '@/queries/actions';
import { useShopList } from '@/queries/browse';
import { Header } from './header';
import { BottomNav, MobileTopBar } from './mobile-bars';
import { RightRail } from './right-rail';
import { SideNav } from './side-nav';

/**
 * End-user layout (PRD §3): phone = top bar + bottom nav; tablet = header +
 * icon rail; laptop = prototype's three columns.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useUserSession();
  const { location, radiusKm } = useBrowseLocation();
  const nearby = useShopList(location, radiusKm, {});
  const unread = useUnreadCount();
  const { toggle } = useFollow();
  const followed = useFollowing();
  const following = new Set(session.status === 'authenticated' ? followed.data?.shops.map((s) => s.id) : []);
  const shops = nearby.data?.pages[0]?.items ?? [];

  const counts = {
    // Live offers in the nearest shops (first page): a lower bound, shown as the prototype's badge.
    deals: shops.reduce((n, s) => n + s.liveOffers, 0),
    unread: session.status === 'authenticated' ? (unread.data?.unreadCount ?? 0) : 0,
  };

  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <Suspense>
        <Header unread={counts.unread} />
      </Suspense>
      <MobileTopBar unread={counts.unread} />
      <div className="mx-auto grid max-w-[1364px] gap-8 px-3 pt-3 sm:px-4 sm:pt-0 md:grid-cols-[72px_minmax(0,1fr)] md:px-6 md:pt-2.5 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[275px_minmax(0,1fr)_322px]">
        <aside className="hidden md:block">
          <div className="sticky top-[106px] lg:hidden">
            <SideNav counts={counts} compact />
          </div>
          <div className="sticky top-[106px] hidden lg:block">
            <SideNav counts={counts} />
          </div>
        </aside>
        <main id="main" className="min-w-0 pb-8">
          {children}
        </main>
        <aside className="hidden xl:block">
          <div className="sticky top-[106px]">
            <RightRail
              shops={location ? shops : []}
              following={following}
              onFollow={(shop) => toggle(shop.id, following.has(shop.id))}
            />
          </div>
        </aside>
      </div>
      <BottomNav />
    </div>
  );
}
