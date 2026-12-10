'use client';

import { ShopPermission, shopRoleCan, type ShopRole, type ShopStatus } from '@adsapp/shared';
import { Badge, type BadgeTone, cn, CountBadge } from '@adsapp/ui';
import {
  BarChart3,
  Bike,
  CreditCard,
  House,
  LifeBuoy,
  type LucideIcon,
  Menu,
  Package,
  QrCode,
  ShoppingBag,
  Store,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { Brand } from '@/components/shell/brand';

interface ShopNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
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
  { href: '/shop/insights', label: 'Insights', icon: BarChart3, permission: ShopPermission.VIEW_INSIGHTS },
  { href: '/shop/profile', label: 'Shop profile', icon: Store, permission: ShopPermission.MANAGE_PROFILE },
  { href: '/shop/delivery', label: 'Delivery', icon: Bike, permission: ShopPermission.MANAGE_PROFILE },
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

export function ShopShell({
  role,
  shopName,
  status,
  userName,
  newOrders,
  onLogout,
  children,
}: {
  role: ShopRole;
  shopName: string;
  status: ShopStatus;
  userName: string | null;
  newOrders: number;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const items = NAV.filter((i) => (i.ownerOnly ? role === 'owner' : shopRoleCan(role, i.permission)));
  const s = SHOP_STATUS_TEXT[status];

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
    <div className="min-h-dvh pb-20 lg:pb-0">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <button type="button" aria-label="Menu" onClick={() => setMenuOpen(true)} className="flex size-11 items-center justify-center rounded-full hover:bg-subtle">
          <Menu className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{shopName}</p>
        </div>
        <Badge tone={s.tone}>{s.label}</Badge>
      </header>

      <div className="mx-auto grid max-w-[1364px] lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:px-6">
        <aside className="hidden lg:block">
          <div className="sticky top-0 flex h-dvh flex-col gap-5 overflow-y-auto py-6">
            <Brand href="/shop" />
            {shopCard}
            {navList}
            <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3 text-sm">
              <Link href="/" className="rounded-control px-3 py-2 font-medium hover:bg-subtle">
                Open Adsapp as a customer
              </Link>
              <button type="button" onClick={onLogout} className="rounded-control px-3 py-2 text-left font-medium text-danger hover:bg-danger-soft">
                Log out
              </button>
            </div>
          </div>
        </aside>
        <main id="main" className="min-w-0 px-0 py-4 sm:px-4 lg:px-0 lg:py-6">
          {children}
        </main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(320px,85vw)] animate-fade-in flex-col gap-4 overflow-y-auto bg-surface p-4">
            <div className="flex items-center justify-between">
              <Brand href="/shop" />
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="flex size-11 items-center justify-center rounded-full hover:bg-subtle">
                <X className="size-5" />
              </button>
            </div>
            {shopCard}
            {navList}
            <button type="button" onClick={onLogout} className="mt-auto min-h-11 rounded-control px-3 text-left font-medium text-danger hover:bg-danger-soft">
              Log out
            </button>
          </div>
        </div>
      )}

      <nav aria-label="Shop" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {items
          .filter((i) => PHONE_TABS.includes(i.href))
          .map((i) => {
            const on = active(pathname, i.href);
            return (
              <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined} className={cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold', on ? 'text-primary' : 'text-muted')}>
                <i.icon className="size-6" aria-hidden />
                {i.label.split(' ')[0]}
                {i.badge === 'orders' && <CountBadge count={newOrders} className="absolute top-1.5 left-1/2 ml-2" />}
              </Link>
            );
          })}
      </nav>
    </div>
  );
}
