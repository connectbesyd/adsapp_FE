'use client';

import { type OwnerShop, ShopPermission, shopRoleCan, type ShopOrderSummary, type ShopRole } from '@adsapp/shared';
import { Badge, Card, CardHeader, cn, Notice } from '@adsapp/ui';
import { ChevronRight, Plus, ScanQrCode } from 'lucide-react';
import { BarChart3, Package, QrCode, ShoppingBag, Store, TicketPercent, Users } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { OrderStatusChip } from '@/components/orders';
import { PageHeader } from '@/components/page-header';
import { SeeAll } from '@/components/see-all';
import { plural, rupees, time } from '@/lib/format';
import { useCanBuy } from '@/lib/native';
import { When } from '@/components/when';
import { ShopQrSheet } from '@/features/shop-page/shop-qr-sheet';
import { StatusCard } from './status-card';

/** Dashboard home (PRD §7): status, today's orders and redemptions, plan, quick links. */
export function ShopHomeView({
  shop,
  role,
  activeOrders,
  newOrders,
  inProgress = 0,
  redemptionsToday,
}: {
  shop: OwnerShop;
  role: ShopRole;
  activeOrders: ShopOrderSummary[] | null;
  newOrders: number;
  /** Accepted, preparing or out for delivery (new ones not counted). */
  inProgress?: number;
  /** All redemptions since India midnight, counted by the server. */
  redemptionsToday: number;
}) {
  // Shops without Delivery (and nothing left to finish) see no order tiles or order list (UX P1-4).
  const takesOrders = shop.deliveryLive || newOrders > 0 || (activeOrders?.length ?? 0) > 0;
  // A suspended shop only finishes its open orders, sees its billing and contacts support.
  const suspended = shop.statusCard.status === 'suspended';
  const closed = !!shop.statusCard.closedAt;
  const canPost = !suspended && shopRoleCan(role, ShopPermission.MANAGE_CATALOG);
  const canRedeem = !suspended && shopRoleCan(role, ShopPermission.REDEEM_COUPONS);
  const [qrOpen, setQrOpen] = useState(false);
  const canBuy = useCanBuy();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* The shop's name is already in the top bar; the page is about today. */}
      <PageHeader title="Today" subtitle={<When>{today}</When>} />
      <StatusCard card={shop.statusCard} shopSlug={shop.slug} shopName={shop.name} owner={role === 'owner'} />

      {(canPost || canRedeem) && (
        <div className="flex gap-3">
          {canPost && (
            <Link href="/shop/offers/new" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-control bg-primary px-4 font-semibold text-white hover:bg-primary-hover">
              <Plus className="size-5" aria-hidden />
              <span className="whitespace-nowrap">New offer</span>
            </Link>
          )}
          {canRedeem && (
            <Link href="/shop/redeem" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-control bg-primary-soft px-4 font-semibold text-primary-ink hover:bg-primary-soft-hover">
              <QrCode className="size-5" aria-hidden />
              <span className="whitespace-nowrap">
                Redeem<span className="hidden min-[400px]:inline"> coupon</span>
              </span>
            </Link>
          )}
        </div>
      )}

      {!takesOrders && !suspended && role === 'owner' && (shop.deliveryAddonActive || canBuy) && (
        <Notice
          tone="info"
          action={
            <Link href={shop.deliveryAddonActive ? '/shop/delivery' : '/shop/billing'} className="font-semibold whitespace-nowrap text-primary-ink hover:underline">
              {shop.deliveryAddonActive ? 'Delivery settings' : 'See packages'}
            </Link>
          }
        >
          {shop.deliveryAddonActive ? 'Switch delivery on to take home-delivery orders.' : 'Take home-delivery orders with a Delivery package.'}
        </Notice>
      )}

      <div className={cn('grid grid-cols-2 gap-3', takesOrders && 'lg:grid-cols-4')}>
        {takesOrders && (
          <>
            <Stat icon={<ShoppingBag className="size-5" />} label="New orders" value={newOrders} href="/shop/orders" />
            <Stat icon={<Package className="size-5" />} label="Orders in progress" value={inProgress} href="/shop/orders" />
          </>
        )}
        {!suspended && <Stat icon={<QrCode className="size-5" />} label="Coupons redeemed today" value={redemptionsToday} href={canRedeem ? '/shop/redeem' : undefined} />}
        <Stat icon={<Users className="size-5" />} label="Followers" value={shop.followerCount} />
      </div>

      <div className={cn('grid gap-4 sm:gap-6', takesOrders && 'xl:grid-cols-[minmax(0,1fr)_340px]')}>
        {takesOrders && (
          <Card className="flex flex-col gap-3 p-4 sm:p-5">
            <CardHeader title="Orders in progress" />
            {activeOrders && activeOrders.length > 0 ? (
              <ul className="flex flex-col divide-y divide-line">
                {activeOrders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/shop/orders/${o.id}`} className="flex items-center gap-3 py-3 hover:bg-subtle">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          #{o.number} · {o.customer.name ?? 'Customer'}
                        </p>
                        <p className="text-sm text-muted">
                          {plural(o.itemCount, 'item')} · {rupees(o.total)} · {time(o.createdAt)}
                        </p>
                      </div>
                      <OrderStatusChip status={o.status} shopSide />
                      <ChevronRight className="size-4 text-muted" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-muted">No orders in progress.</p>
            )}
            <SeeAll href="/shop/orders" what="orders" className="-mt-2" />
          </Card>
        )}

        <div className={cn('grid gap-4 sm:gap-6', !takesOrders && 'md:grid-cols-2')}>
          {role === 'owner' && !closed && (
            <Card className="flex flex-col gap-2 p-4 sm:p-5">
              <CardHeader title="Your plan" action={<Badge tone="primary">{shop.planCode[0]!.toUpperCase() + shop.planCode.slice(1)}</Badge>} />
              <p className="text-sm text-muted">
                {shop.planCode === 'free' && canBuy ? 'Offers and coupons need a paid plan.' : 'See your limits and invoices.'}
                {shop.deliveryAddonActive && ' Delivery is on.'}
              </p>
              <Link href="/shop/billing" className="text-sm font-semibold text-primary-ink hover:underline">
                {shop.planCode === 'free' && canBuy ? 'Upgrade' : 'Plan & billing'} →
              </Link>
            </Card>
          )}
          {!suspended && (
            <Card className="flex flex-col gap-1 p-2">
              {canPost && <QuickLink href="/shop/offers" icon={<TicketPercent className="size-5" />}>Offers & coupons</QuickLink>}
              {shopRoleCan(role, ShopPermission.VIEW_INSIGHTS) && <QuickLink href="/shop/insights" icon={<BarChart3 className="size-5" />}>Insights</QuickLink>}
              <QuickLink href={`/s/${shop.slug}`} icon={<Store className="size-5" />}>See your shop page</QuickLink>
              <QuickLink onClick={() => setQrOpen(true)} icon={<ScanQrCode className="size-5" />}>Shop QR code</QuickLink>
            </Card>
          )}
        </div>
      </div>

      <ShopQrSheet
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        id={shop.id}
        name={shop.name}
        slug={shop.slug}
        description={
          shop.statusCard.status === 'live'
            ? 'Customers who scan it open your shop. Print it for your counter.'
            : 'It works once your shop is live, and it never changes: print it now for your counter.'
        }
      />
    </div>
  );
}

function Stat({ icon, label, value, href }: { icon: ReactNode; label: string; value: number; href?: string }) {
  const body = (
    <Card className="flex h-full flex-col gap-1 p-4">
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <span className="shrink-0 text-primary-ink" aria-hidden>
          {icon}
        </span>
      </span>
      <span className="text-2xl font-semibold tabular-nums">{value.toLocaleString('en-IN')}</span>
    </Card>
  );
  return href ? (
    <Link href={href} className="block hover:opacity-90">
      {body}
    </Link>
  ) : (
    body
  );
}

function QuickLink({ href, onClick, icon, children }: { href?: string; onClick?: () => void; icon: ReactNode; children: ReactNode }) {
  const cls = 'flex min-h-12 w-full items-center gap-3 rounded-control px-3 text-left font-medium hover:bg-subtle';
  const body = (
    <>
      <span className="text-primary" aria-hidden>
        {icon}
      </span>
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-4 text-muted" aria-hidden />
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}
