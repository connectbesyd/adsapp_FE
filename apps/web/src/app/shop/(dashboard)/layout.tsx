'use client';

import { isApiError } from '@adsapp/api';
import { Button, Card, EmptyState, ErrorState, Spinner } from '@adsapp/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Store } from '@/components/solid-icons';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { Brand } from '@/components/shell/brand';
import { canOpenShopPage, openWhenSuspended, ShopShell } from '@/features/shop-dashboard/shop-shell';
import { useOrderChime } from '@/lib/chime';
import { useShopSession, useUserSession } from '@/lib/session';
import { ownerShopQuery, ShopContext, useNewOrderCount } from '@/queries/shop';

/**
 * Shop dashboard guard: owner (customer session with role owner) or staff
 * login. A UX gate only — every /shop route is checked by @ShopAccess.
 */
export default function ShopDashboardLayout({ children }: { children: ReactNode }) {
  const session = useShopSession();
  const user = useUserSession();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const shop = useQuery({
    ...ownerShopQuery(session.client!, `${session.role}:${session.name ?? ''}`),
    enabled: session.status === 'authenticated',
  });
  const suspended = shop.data?.statusCard.status === 'suspended';
  const closed = !!shop.data?.statusCard.closedAt;
  // A suspended shop can still have orders to finish, even with delivery off.
  const counts = useNewOrderCount(!!shop.data?.deliveryLive || suspended);
  useOrderChime(counts.data?.placed);

  const notSetUp = isApiError(shop.error, 'SHOP_NOT_SET_UP');
  useEffect(() => {
    if (session.status === 'anonymous' && !user.user) router.replace(`/shop/login?next=${encodeURIComponent(pathname)}`);
    if (notSetUp) router.replace('/shop/setup/1');
  }, [session.status, user.user, notSetUp, router, pathname]);

  if (session.status === 'unknown' || (session.status === 'authenticated' && shop.isPending) || notSetUp) {
    return <Centered><Spinner /></Centered>;
  }
  if (session.status === 'anonymous') {
    // Logged in, but as a customer: running a shop needs an owner or staff login.
    return (
      <Centered>
        <Card className="max-w-md">
          <EmptyState
            icon={<Store className="size-6" />}
            title="This account has no shop"
            body="You're logged in as a customer. Register your shop (we verify your phone and email), or log in with a staff login ID."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/shop/signup" className="inline-flex h-11 items-center rounded-control bg-primary px-4 font-semibold text-white">Register a shop</Link>
                <Link href="/shop/login" className="inline-flex h-11 items-center rounded-control border border-line px-4 font-semibold">Staff login</Link>
              </div>
            }
          />
        </Card>
      </Centered>
    );
  }
  if (shop.isError || !shop.data) {
    return (
      <Centered>
        <Card className="max-w-md">
          {isApiError(shop.error, 'STAFF_DISABLED') ? (
            <EmptyState title="Your staff login is paused" body="The shop's plan has no staff logins right now. It comes back when the owner upgrades." action={<Button variant="outline" onClick={() => void session.client?.session.logout()}>Log out</Button>} />
          ) : (
            <ErrorState onRetry={() => void shop.refetch()} />
          )}
        </Card>
      </Centered>
    );
  }

  return (
    <ShopContext.Provider value={{ client: session.client!, role: session.role!, shop: shop.data }}>
      <ShopShell
        role={session.role!}
        shopName={shop.data.name}
        status={shop.data.statusCard.status}
        closed={closed}
        userName={session.name}
        newOrders={counts.data?.placed ?? 0}
        hasDelivery={shop.data.deliveryAddonActive}
        onLogout={() =>
          void session.client!.session.logout().finally(() => {
            qc.clear();
            router.push('/shop/login');
          })
        }
      >
        {suspended && !openWhenSuspended(pathname) ? (
          <Card>
            <EmptyState
              icon={<Store className="size-6" />}
              title={closed ? 'Your shop is closed' : 'Your shop is suspended'}
              body={closed ? 'It was closed for good, so this page doesn’t open any more.' : 'This page opens again when your shop is restored. You can still finish the orders you have.'}
              action={<Link href="/shop" className="font-semibold text-primary-ink hover:underline">Back to the dashboard</Link>}
            />
          </Card>
        ) : canOpenShopPage(session.role!, pathname) ? (
          children
        ) : (
          <Card>
            <EmptyState
              icon={<Store className="size-6" />}
              title="Only the shop owner can open this"
              body="Your staff login can handle orders, offers, items, appointments and redemptions."
              action={<Link href="/shop" className="font-semibold text-primary-ink hover:underline">Back to the dashboard</Link>}
            />
          </Card>
        )}
      </ShopShell>
    </ShopContext.Provider>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <Brand />
      {children}
    </div>
  );
}
