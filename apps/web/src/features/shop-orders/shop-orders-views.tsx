'use client';

import { type OrderStatus, type ShopOrder, type ShopOrderSummary } from '@adsapp/shared';
import { Button, Card, DateField, EmptyState, ErrorState, KeyValue, Notice, Select, Skeleton, Switch, Tabs } from '@adsapp/ui';
import { ListFilter } from 'lucide-react';
import { MapPin, Phone, ShoppingBag } from '@/components/solid-icons';
import Link from 'next/link';
import { OrderLines, OrderStatusChip, OrderTimeline, SHOP_ORDER_STATUS_TEXT } from '@/components/orders';
import { PageHeader } from '@/components/page-header';
import { dateTime, phone, plural, rupees, time } from '@/lib/format';
import { OrderActions } from './order-actions';

export type BoardTab = 'placed' | 'active' | 'history';
export interface HistoryFilters {
  status: 'all' | OrderStatus;
  from: string;
  to: string;
}

/** Orders board (S-11) and history (S-12). */
export function ShopOrdersView({
  tab,
  onTabChange,
  orders,
  counts,
  state,
  filters,
  onFiltersChange,
  hasMore,
  onLoadMore,
  onRetry,
  errorText,
  onMove,
  soundOn,
  onSoundChange,
  takesOrders,
}: {
  tab: BoardTab;
  onTabChange: (t: BoardTab) => void;
  orders: ShopOrderSummary[];
  counts: { placed: number; active: number };
  state: 'loading' | 'error' | 'ready';
  filters: HistoryFilters;
  onFiltersChange: (f: HistoryFilters) => void;
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  /** The server's reason when it refused the filters (e.g. "from" after "to"). */
  errorText?: string;
  onMove: (order: ShopOrderSummary, status: Exclude<OrderStatus, 'placed'>, reason: string | null) => Promise<void>;
  soundOn: boolean;
  onSoundChange: (on: boolean) => void;
  takesOrders: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Orders" actions={<div className="w-52"><Switch label="Sound for new orders" checked={soundOn} onChange={onSoundChange} /></div>} />
      {!takesOrders && (
        <Notice tone="warning" title="You're not taking new orders" action={<Link href="/shop/delivery" className="font-semibold underline">Delivery settings</Link>}>
          Orders already placed are still here to finish.
        </Notice>
      )}
      <Card className="px-4 pt-1 sm:px-5">
        <Tabs<BoardTab>
          label="Orders"
          className="border-none"
          value={tab}
          onChange={onTabChange}
          items={[
            { value: 'placed', label: 'New', count: counts.placed },
            { value: 'active', label: 'In progress', count: counts.active },
            { value: 'history', label: 'History' },
          ]}
        />
      </Card>
      {tab === 'history' && (
        <Card className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:p-5">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Status
            <Select icon={<ListFilter />} value={filters.status} onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as HistoryFilters['status'] })}>
              <option value="all">All</option>
              {(Object.keys(SHOP_ORDER_STATUS_TEXT) as OrderStatus[]).map((s) => (
                <option key={s} value={s}>
                  {SHOP_ORDER_STATUS_TEXT[s]}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex flex-col gap-1 text-sm font-medium">
            <span aria-hidden>From</span>
            <DateField aria-label="From date" clearable placeholder="Any day" max={filters.to || undefined} value={filters.from} onChange={(v) => onFiltersChange({ ...filters, from: v })} />
          </div>
          <div className="flex flex-col gap-1 text-sm font-medium">
            <span aria-hidden>To</span>
            <DateField aria-label="To date" clearable placeholder="Any day" min={filters.from || undefined} value={filters.to} onChange={(v) => onFiltersChange({ ...filters, to: v })} />
          </div>
        </Card>
      )}
      {state === 'loading' ? (
        <Skeleton className="h-40" />
      ) : state === 'error' ? (
        <Card>
          <ErrorState title={errorText ? 'Check the filters' : undefined} body={errorText} onRetry={errorText ? undefined : onRetry} />
        </Card>
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState icon={<ShoppingBag className="size-6" />} title={tab === 'placed' ? 'No new orders' : tab === 'active' ? 'Nothing in progress' : 'No orders found'} body={tab === 'placed' ? 'New orders appear here with a sound.' : undefined} />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Card className="flex flex-col gap-3 p-4 sm:p-5">
                <Link href={`/shop/orders/${o.id}`} className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-semibold">
                      #{o.number} · {o.customer.name ?? 'Customer'}
                    </p>
                    <p className="text-sm text-muted">
                      {plural(o.itemCount, 'item')} · {rupees(o.total)} · {o.area ?? '—'} · {time(o.createdAt)}
                    </p>
                  </div>
                  <OrderStatusChip status={o.status} shopSide />
                </Link>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <OrderActions size="sm" nextStatuses={o.nextStatuses} onMove={(s, r) => onMove(o, s, r)} />
                  <Link href={`/shop/orders/${o.id}`} className="text-sm font-semibold text-primary-ink hover:underline">
                    Details →
                  </Link>
                </div>
              </Card>
            </li>
          ))}
          {hasMore && (
            <li className="flex flex-col">
              <Button variant="outline" onClick={onLoadMore}>
                Show more
              </Button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

/** One order for the shop (S-12): items, customer (phone: own orders only), address, timeline. */
export function ShopOrderDetailView({ order, onMove }: { order: ShopOrder; onMove: (status: Exclude<OrderStatus, 'placed'>, reason: string | null) => Promise<void> }) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={`Order #${order.number}`} subtitle={dateTime(order.createdAt)} back={{ href: '/shop/orders', label: 'Back to orders' }} actions={<OrderStatusChip status={order.status} shopSide />} />
      {order.nextStatuses.length > 0 && (
        <Card className="p-4 sm:p-5">
          <OrderActions nextStatuses={order.nextStatuses} onMove={onMove} />
        </Card>
      )}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <h2 className="text-base font-semibold">Customer</h2>
          <dl className="grid gap-3">
            <KeyValue label="Name">{order.customer.name ?? '—'}</KeyValue>
            {order.customer.phone && (
              <KeyValue label="Phone">
                <a href={`tel:${order.customer.phone}`} className="inline-flex items-center gap-2 text-primary-ink hover:underline">
                  <Phone className="size-4" aria-hidden /> {phone(order.customer.phone)}
                </a>
              </KeyValue>
            )}
            {order.address && (
              <KeyValue label={`Deliver to · ${order.address.label}`}>
                <span className="flex flex-col gap-1">
                  {[order.address.line, order.address.landmark, order.address.area, order.address.pincode].filter(Boolean).join(', ')}
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${order.address.lat},${order.address.lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-ink hover:underline">
                    <MapPin className="size-4" aria-hidden /> Directions
                  </a>
                </span>
              </KeyValue>
            )}
            {order.note && <KeyValue label="Note">“{order.note}”</KeyValue>}
            <KeyValue label="Payment">Cash on delivery</KeyValue>
          </dl>
          <OrderLines items={order.items} subtotal={order.subtotal} deliveryFee={order.deliveryFee} discount={order.discount} coupon={order.coupon} total={order.total} />
        </Card>
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <h2 className="text-base font-semibold">Timeline</h2>
          <OrderTimeline timeline={order.timeline} status={order.status} />
        </Card>
      </div>
    </div>
  );
}
