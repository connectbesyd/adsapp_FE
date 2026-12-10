'use client';

import { type OwnerShop, type Redemption, type ShopOrderSummary, type ShopRole } from '@adsapp/shared';
import { Badge, Card, CardHeader, EmptyState } from '@adsapp/ui';
import { ChevronRight, Package, Plus, QrCode, ShoppingBag, TicketPercent, Users } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { OrderStatusChip } from '@/components/orders';
import { PageHeader } from '@/components/page-header';
import { plural, rupees, time } from '@/lib/format';
import { StatusCard } from './status-card';

/** Dashboard home (PRD §7): status, today's orders and redemptions, plan, quick links. */
export function ShopHomeView({
  shop,
  role,
  activeOrders,
  newOrders,
  redemptionsToday,
}: {
  shop: OwnerShop;
  role: ShopRole;
  activeOrders: ShopOrderSummary[] | null;
  newOrders: number;
  redemptionsToday: Redemption[];
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={shop.name} subtitle="Here's your shop today." />
      <StatusCard card={shop.statusCard} shopSlug={shop.slug} shopName={shop.name} />

      <div className="grid grid-cols-2 gap-3 px-4 sm:px-0 lg:grid-cols-4">
        <Stat icon={<ShoppingBag className="size-5" />} label="New orders" value={newOrders} href={shop.deliveryLive ? '/shop/orders' : undefined} />
        <Stat icon={<Package className="size-5" />} label="Orders in progress" value={activeOrders?.length ?? 0} />
        <Stat icon={<QrCode className="size-5" />} label="Coupons redeemed today" value={redemptionsToday.length} href="/shop/redeem" />
        <Stat icon={<Users className="size-5" />} label="Followers" value={shop.followerCount} />
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="flex flex-col gap-3 p-4 sm:p-5">
          <CardHeader title="Orders in progress" action={<Link href="/shop/orders" className="text-sm font-semibold text-primary-ink hover:underline">All orders</Link>} />
          {!shop.deliveryLive ? (
            <EmptyState
              icon={<ShoppingBag className="size-6" />}
              title="Not taking orders"
              body={shop.deliveryAddonActive ? 'Switch delivery on to take home-delivery orders.' : 'Home-delivery orders need the Delivery add-on.'}
              action={
                role === 'owner' && (
                  <Link href={shop.deliveryAddonActive ? '/shop/delivery' : '/shop/billing'} className="font-semibold text-primary-ink hover:underline">
                    {shop.deliveryAddonActive ? 'Delivery settings' : 'Get the Delivery add-on'}
                  </Link>
                )
              }
            />
          ) : activeOrders && activeOrders.length > 0 ? (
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
        </Card>

        <div className="flex flex-col gap-4 sm:gap-6">
          {role === 'owner' && (
            <Card className="flex flex-col gap-2 p-4 sm:p-5">
              <CardHeader title="Your plan" action={<Badge tone="primary">{shop.planCode[0]!.toUpperCase() + shop.planCode.slice(1)}</Badge>} />
              <p className="text-sm text-muted">
                {shop.planCode === 'free' ? 'Offers and coupons need a paid plan.' : 'See your limits and invoices.'}
                {shop.deliveryAddonActive && ' Delivery add-on active.'}
              </p>
              <Link href="/shop/billing" className="text-sm font-semibold text-primary-ink hover:underline">
                {shop.planCode === 'free' ? 'Upgrade' : 'Plan & billing'} →
              </Link>
            </Card>
          )}
          <Card className="flex flex-col gap-1 p-2">
            <QuickLink href="/shop/offers/new" icon={<Plus className="size-5" />}>New offer</QuickLink>
            <QuickLink href="/shop/redeem" icon={<QrCode className="size-5" />}>Redeem a coupon</QuickLink>
            <QuickLink href="/shop/offers" icon={<TicketPercent className="size-5" />}>Offers & coupons</QuickLink>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, href }: { icon: ReactNode; label: string; value: number; href?: string }) {
  const body = (
    <Card className="flex h-full flex-col gap-2 p-4">
      <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary-ink" aria-hidden>
        {icon}
      </span>
      <span className="text-2xl font-semibold">{value.toLocaleString('en-IN')}</span>
      <span className="text-sm text-muted">{label}</span>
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

function QuickLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className="flex min-h-12 items-center gap-3 rounded-control px-3 font-medium hover:bg-subtle">
      <span className="text-primary" aria-hidden>
        {icon}
      </span>
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-4 text-muted" aria-hidden />
    </Link>
  );
}
