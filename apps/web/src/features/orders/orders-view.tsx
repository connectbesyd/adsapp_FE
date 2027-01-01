'use client';

import { errorMessage } from '@adsapp/api';
import { type CustomerOrder, type CustomerOrderSummary, imageSrcSet } from '@adsapp/shared';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  KeyValue,
  Notice,
  Skeleton,
  Tabs,
  Textarea,
} from '@adsapp/ui';
import { MessageCircle, Package, Phone } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { OrderLines, OrderStatusChip, OrderTimeline } from '@/components/orders';
import { PageHeader } from '@/components/page-header';
import { dateTime, plural, rupees } from '@/lib/format';

export type OrderListFilter = 'active' | 'past' | 'all';

/** Customer's orders (U-17). */
export function OrdersListView({
  filter,
  onFilterChange,
  orders,
  state,
  hasMore,
  onLoadMore,
  onRetry,
}: {
  filter: OrderListFilter;
  onFilterChange: (f: OrderListFilter) => void;
  orders: CustomerOrderSummary[];
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Your orders" />
      <Card className="px-4 pt-1 sm:px-[18px]">
        <Tabs<OrderListFilter>
          label="Orders"
          value={filter}
          onChange={onFilterChange}
          className="border-none"
          items={[
            { value: 'active', label: 'In progress' },
            { value: 'past', label: 'Past' },
            { value: 'all', label: 'All' },
          ]}
        />
      </Card>
      {state === 'loading' ? (
        <Skeleton className="h-28" />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Package className="size-6" />}
            title={filter === 'active' ? 'No orders in progress' : 'No orders yet'}
            body="Order from shops that show “Order online” on their page."
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="block">
                <Card className="hover:bg-subtle flex items-center gap-3 p-4 sm:p-[18px]">
                  <Avatar
                    src={o.shop.logo?.sizes.sm}
                    srcSet={imageSrcSet(o.shop.logo)}
                    name={o.shop.name}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-semibold break-words">{o.shop.name}</p>
                    <p className="text-muted text-sm">
                      #{o.number} · {plural(o.itemCount, 'item')} · {dateTime(o.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <OrderStatusChip status={o.status} />
                    <span className="font-semibold">{rupees(o.total)}</span>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
          {hasMore && (
            <Button variant="outline" onClick={onLoadMore}>
              Show older orders
            </Button>
          )}
        </ul>
      )}
    </div>
  );
}

/** One order with its timeline (U-17); cancel only while the server says `canCancel`. */
export function OrderDetailView({
  order,
  onCancel,
}: {
  order: CustomerOrder;
  onCancel: (reason: string) => Promise<void>;
}) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title={`Order #${order.number}`}
        subtitle={dateTime(order.createdAt)}
        back={{ href: '/orders', label: 'Back to orders' }}
        actions={<OrderStatusChip status={order.status} />}
      />
      {order.statusReason && (
        <Notice
          tone="danger"
          title={
            order.status === 'rejected'
              ? 'The shop rejected this order'
              : 'This order was cancelled'
          }
        >
          “{order.statusReason}”
        </Notice>
      )}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
          <h2 className="text-base font-semibold">Status</h2>
          <OrderTimeline timeline={order.timeline} status={order.status} />
        </Card>
        <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
          <Link href={`/s/${order.shop.slug}`} className="flex items-center gap-3">
            <Avatar
              src={order.shop.logo?.sizes.sm}
              srcSet={imageSrcSet(order.shop.logo)}
              name={order.shop.name}
              size="sm"
            />
            <span className="font-semibold">{order.shop.name}</span>
          </Link>
          <div className="flex gap-2">
            {(order.shop.landline || order.shop.whatsapp) && (
              <a
                href={`tel:${(order.shop.landline ?? order.shop.whatsapp)!.replace(/\s/g, '')}`}
                className="bg-canvas inline-flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold"
              >
                <Phone className="size-4" aria-hidden /> Call shop
              </a>
            )}
            {order.shop.whatsapp && (
              <a
                href={`https://wa.me/${order.shop.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-success-soft text-success inline-flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold"
              >
                <MessageCircle className="size-4" aria-hidden /> WhatsApp
              </a>
            )}
          </div>
          <OrderLines
            items={order.items}
            subtotal={order.subtotal}
            deliveryFee={order.deliveryFee}
            discount={order.discount}
            coupon={order.coupon}
            total={order.total}
          />
          <dl className="border-line grid gap-3 border-t pt-3">
            {order.address && (
              <KeyValue label={`Deliver to · ${order.address.label}`}>
                {[
                  order.address.line,
                  order.address.landmark,
                  order.address.area,
                  order.address.pincode,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </KeyValue>
            )}
            {order.note && <KeyValue label="Your note">{order.note}</KeyValue>}
          </dl>
          {order.canCancel && (
            <Button variant="danger-soft" onClick={() => setCancelling(true)}>
              Cancel order
            </Button>
          )}
        </Card>
      </div>
      <ConfirmDialog
        open={cancelling}
        onClose={() => setCancelling(false)}
        title="Cancel this order?"
        body={`You can cancel until the shop accepts it.${order.coupon ? ' Your coupon goes back to your wallet.' : ''}`}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          setBusy(true);
          setError(null);
          onCancel(reason)
            .then(() => setCancelling(false))
            .catch((e: unknown) => setError(errorMessage(e)))
            .finally(() => setBusy(false));
        }}
      >
        <Field label="Reason" optional error={error ?? undefined}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </Field>
      </ConfirmDialog>
    </div>
  );
}
