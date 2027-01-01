'use client';

import { ShopPermission, shopRoleCan, type ShopRole, type ShopStatus } from '@adsapp/shared';
import { Badge, type BadgeTone, Card, cn, CountBadge, ThemeSetting } from '@adsapp/ui';
import { Ellipsis, Menu, X } from 'lucide-react';
import { BarChart3, Bike, CalendarClock, Clapperboard, CreditCard, GalleryHorizontal, House, LifeBuoy, Megaphone, Package, QrCode, ShoppingBag, Store, TicketPercent, Users, type AppIcon } from '@/components/solid-icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Brand } from '@/components/shell/brand';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { useUnreadCount } from '@/queries/account';

interface ShopNavItem {
  href: string;
  label: string;
  icon: AppIcon;
  permission: ShopPermission;
  badge?: 'orders';
  ownerOnly?: boolean;
}

/** Dashboard areas (PRD §7 "Dashboard areas"). */
const NAV: ShopNavItem[] = [
  { href: '/shop', label: 'Home', icon: House, permission: ShopPermission.VIEW_SHOP },
  { href: '/shop/orders', label: 'Orders', icon: ShoppingBag, permission: ShopPermission.HANDLE_ORDERS, badge: 'orders' },
  { href: '/shop/redeem', label: 'Redeem', icon: QrCode, permission: ShopPermission.REDEEM_COUPONS },
  { href: '/shop/offers', label: 'Offers & coupons', icon: TicketPercent, permission: ShopPermission.MANAGE_CATALOG },
  { href: '/shop/items', label: 'Items', icon: Package, permission: ShopPermission.MANAGE_CATALOG },
  { href: '/shop/appointments', label: 'Appointments', icon: CalendarClock, permission: ShopPermission.HANDLE_APPOINTMENTS },
  { href: '/shop/insights', label: 'Insights', icon: BarChart3, permission: ShopPermission.VIEW_INSIGHTS },
  { href: '/shop/profile', label: 'Shop profile', icon: Store, permission: ShopPermission.MANAGE_PROFILE },
  { href: '/shop/delivery', label: 'Delivery', icon: Bike, permission: ShopPermission.MANAGE_PROFILE },
  { href: '/shop/banners', label: 'Area banners', icon: GalleryHorizontal, permission: ShopPermission.MANAGE_PROFILE },
  { href: '/shop/videos', label: 'Videos', icon: Clapperboard, permission: ShopPermission.MANAGE_PROFILE },
  { href: '/shop/reel-requests', label: 'Reel requests', icon: Megaphone, permission: ShopPermission.MANAGE_PROFILE },
  { href: '/shop/billing', label: 'Plan & billing', icon: CreditCard, permission: ShopPermission.MANAGE_BILLING },
  { href: '/shop/staff', label: 'Staff', icon: Users, permission: ShopPermission.MANAGE_STAFF },
  // /tickets is @Roles('user', 'owner'): staff logins can't raise tickets.
  { href: '/shop/help', label: 'Help', icon: LifeBuoy, permission: ShopPermission.VIEW_SHOP, ownerOnly: true },
];

const PHONE_TABS = ['/shop', '/shop/orders', '/shop/redeem', '/shop/offers'];

export const SHOP_STATUS_TEXT: Record<ShopStatus, { label: string; tone: BadgeTone }> = {
  setting_up: { label: 'Setting up', tone: 'neutral' },
  going_live: { label: 'Going live', tone: 'warning' },
  live: { label: 'Live', tone: 'success' },
  paused: { label: 'Paused', tone: 'danger' },
  suspended: { label: 'Suspended', tone: 'danger' },
};

function active(pathname: string, href: string) {
  return href === '/shop' ? pathname === '/shop' : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Whether this login may open a dashboard page (same rules as the menu). Pages
 * outside the menu (e.g. /shop/account/password) are left to the page. A UX
 * gate only: the API refuses anyway, but a staff login opening an owner page
 * from an old link should be told why, not "check your connection".
 */
export function canOpenShopPage(role: ShopRole, pathname: string): boolean {
  const item = NAV.filter((i) => i.href !== '/shop' && active(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0];
  if (!item) return true;
  return item.ownerOnly ? role === 'owner' : shopRoleCan(role, item.permission);
}

/** What still works while Adsapp has the shop suspended: finish open orders, billing, support. */
const WHEN_SUSPENDED = ['/shop', '/shop/orders', '/shop/billing', '/shop/help'];

/** Whether a suspended shop may open this page. The API refuses the rest with SHOP_SUSPENDED. */
export function openWhenSuspended(pathname: string): boolean {
  const item = NAV.find((i) => i.href !== '/shop' && active(pathname, i.href));
  return !item || WHEN_SUSPENDED.includes(item.href);
}

export function ShopShell({
  role,
  shopName,
  status,
  closed = false,
  userName,
  newOrders,
  hasDelivery,
  onLogout,
  children,
}: {
  role: ShopRole;
  shopName: string;
  status: ShopStatus;
  /** Closed for good (`status` is `suspended` then). */
  closed?: boolean;
  userName: string | null;
  newOrders: number;
  /** The Delivery add-on is active: Orders gets a bottom tab on phones (UX P1-3). */
  hasDelivery: boolean;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const unread = useUnreadCount(role === 'staff');
  const [menuOpen, setMenuOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // The phone menu is a modal: focus moves in, Tab stays inside, Esc closes
  // it and focus goes back to the button that opened it.
  useEffect(() => {
    if (!menuOpen) return;
    const panel = panelRef.current;
    const opener = (document.activeElement as HTMLElement | null) ?? menuButtonRef.current;
    (panel?.querySelector<HTMLElement>('a[aria-current="page"]') ?? panel?.querySelector<HTMLElement>('a[href], button'))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const focusable = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = overflow;
      opener?.focus();
    };
  }, [menuOpen]);
  const items = NAV.filter((i) => (i.ownerOnly ? role === 'owner' : shopRoleCan(role, i.permission)) && (status !== 'suspended' || WHEN_SUSPENDED.includes(i.href)));
  // Orders is a bottom tab only for shops that take orders (or still have new ones to handle).
  const phoneTabs = PHONE_TABS.filter((href) => href !== '/shop/orders' || hasDelivery || newOrders > 0);
  const s = closed ? { label: 'Closed', tone: 'neutral' as const } : SHOP_STATUS_TEXT[status];
  const moreActive = items.some((i) => !phoneTabs.includes(i.href) && active(pathname, i.href));

  const navList = (
    <nav aria-label="Shop dashboard" className="flex flex-col gap-1">
      {items.map((i) => {
        const on = active(pathname, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            onClick={() => setMenuOpen(false)}
            aria-current={on ? 'page' : undefined}
            className={cn('flex min-h-11 items-center gap-3 rounded-control px-3 font-medium', on ? 'bg-primary-soft text-ink' : 'hover:bg-subtle')}
          >
            <i.icon className={cn('size-5', on && 'text-primary')} aria-hidden strokeWidth={1.75} />
            <span className="flex-1">{i.label}</span>
            {i.badge === 'orders' && <CountBadge count={newOrders} />}
          </Link>
        );
      })}
      {role === 'staff' && (
        <Link href="/shop/account/password" className="flex min-h-11 items-center gap-3 rounded-control px-3 font-medium hover:bg-subtle">
          <Users className="size-5" aria-hidden strokeWidth={1.75} /> Change password
        </Link>
      )}
    </nav>
  );

  const appearance = (
    <div className="flex flex-col gap-1.5 px-3">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Appearance</p>
      <ThemeSetting compact />
    </div>
  );

  const shopCard = (
    <div className="flex flex-col gap-1 rounded-card bg-canvas p-3">
      <p className="truncate font-semibold">{shopName}</p>
      <div className="flex items-center justify-between gap-2">
        <Badge tone={s.tone}>{s.label}</Badge>
        <span className="truncate text-xs text-muted">{role === 'owner' ? 'Owner' : `Staff · ${userName ?? ''}`}</span>
      </div>
    </div>
  );

  return (
    // The bottom nav is 4rem plus the home-indicator inset (viewport-fit=cover), so the page clears both.
    // `--shop-bar`: the laptop bar's height, for what sticks below it (the live previews).
    <div className="min-h-dvh pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:[--shop-bar:6rem]">
      {/* One bar on every screen, with the bell (owner, 31 Dec 2026). Laptops: the logo, as in the
          customer app. Phones and tablets: the menu button, the shop's name and its status. */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface lg:border-b-0">
        <div className="mx-auto flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-3 px-4 pt-[env(safe-area-inset-top)] lg:h-24 lg:max-w-[1364px] lg:px-6">
          <Brand href="/shop" className="hidden shrink-0 lg:flex" />
          {/* The menu (every dashboard area) opens from here, and from the "More" tab. */}
          <button ref={menuButtonRef} type="button" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-subtle lg:hidden">
            <Menu className="size-5" />
          </button>
          <p className="min-w-0 flex-1 truncate font-semibold lg:hidden">{shopName}</p>
          <Badge tone={s.tone} className="lg:hidden">{s.label}</Badge>
          <div className="shrink-0 lg:ml-auto">
            <NotificationsMenu unread={unread.data?.unreadCount ?? 0} shop={role} />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1364px] lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:px-6">
        <aside className="hidden lg:block">
          <div className="sticky top-24 flex h-[calc(100dvh-6rem)] flex-col py-6">
            {/* One white card like the customer app's menu (31 Dec 2026). Taller than the screen, it
                scrolls inside. */}
            <Card className="flex min-h-0 scrollbar-none flex-col gap-3 overflow-y-auto p-3">
              {shopCard}
              {navList}
              <div className="flex flex-col gap-1 border-t border-line pt-3 text-sm">
                <div className="pb-2">{appearance}</div>
                {role === 'owner' && (
                  <Link href="/" className="rounded-control px-3 py-2 font-medium hover:bg-subtle">
                    Open Adsapp as a customer
                  </Link>
                )}
                <button type="button" onClick={onLogout} className="rounded-control px-3 py-2 text-left font-medium text-danger hover:bg-danger-soft">
                  Log out
                </button>
              </div>
            </Card>
          </div>
        </aside>
        {/* A 12 px gutter on phones, so cards keep their rounded corners off the screen edge (UX P2-4). */}
        <main id="main" className="min-w-0 px-3 py-4 sm:px-4 lg:px-0 lg:py-6">
          {children}
        </main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" tabIndex={-1} aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Shop menu" className="absolute inset-y-0 left-0 flex w-[min(320px,85vw)] animate-fade-in flex-col gap-4 overflow-y-auto bg-surface p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <Brand href="/shop" />
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="flex size-11 items-center justify-center rounded-full hover:bg-subtle">
                <X className="size-5" />
              </button>
            </div>
            {shopCard}
            {navList}
            {appearance}
            <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
              {role === 'owner' && (
                <Link href="/" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-control px-3 font-medium hover:bg-subtle">
                  Open Adsapp as a customer
                </Link>
              )}
              <button type="button" onClick={onLogout} className="min-h-11 rounded-control px-3 text-left font-medium text-danger hover:bg-danger-soft">
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      <nav aria-label="Shop" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {items
          .filter((i) => phoneTabs.includes(i.href))
          .map((i) => {
            const on = active(pathname, i.href);
            return (
              <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined} className={cn('relative flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold', on ? 'text-primary-ink' : 'text-muted')}>
                <span className={cn('flex h-8 items-center rounded-full px-4', on && 'bg-primary-soft')}>
                  <i.icon className="size-6" aria-hidden />
                </span>
                {i.label.split(' ')[0]}
                {i.badge === 'orders' && <CountBadge count={newOrders} className="absolute top-1.5 left-1/2 ml-2" />}
              </Link>
            );
          })}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          className={cn(
            'flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold',
            moreActive ? 'text-primary-ink' : 'text-muted',
          )}
        >
          <span className={cn('flex h-8 items-center rounded-full px-4', moreActive && 'bg-primary-soft')}>
            <Ellipsis className="size-6" aria-hidden />
          </span>
          More
        </button>
      </nav>
    </div>
  );
}
