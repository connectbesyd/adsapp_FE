import { type CustomerOrder, type OrderEvent, type OrderLine, type OrderStatus } from '@adsapp/shared';
import { Badge, type BadgeTone, cn } from '@adsapp/ui';
import { Check, X } from 'lucide-react';
import { dateTime, rupees } from '@/lib/format';

export const ORDER_STATUS_TEXT: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  placed: { label: 'Waiting for the shop', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'primary' },
  preparing: { label: 'Preparing', tone: 'primary' },
  out_for_delivery: { label: 'Out for delivery', tone: 'primary' },
  delivered: { label: 'Delivered', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

/** Shop-side wording for the same statuses. */
export const SHOP_ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  placed: 'New',
  accepted: 'Accepted',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export function OrderStatusChip({ status, shopSide }: { status: OrderStatus; shopSide?: boolean }) {
  const s = ORDER_STATUS_TEXT[status];
  return <Badge tone={s.tone}>{shopSide ? SHOP_ORDER_STATUS_TEXT[status] : s.label}</Badge>;
}

const PATH: OrderStatus[] = ['placed', 'accepted', 'preparing', 'out_for_delivery'];

/**
 * Status timeline (U-17, S-12). Shows what happened (from the server's
 * events) and, for an order still moving, the steps still to come.
 * Three steps (owner, 31 Dec 2026): "Preparing" only when the shop used it, and never "Delivered";
 * the status label at the top of the page says that.
 */
export function OrderTimeline({ timeline, status }: { timeline: OrderEvent[]; status: OrderStatus }) {
  const done = new Map(timeline.map((e) => [e.status, e]));
  const ended = status === 'rejected' || status === 'cancelled';
  const steps: OrderStatus[] = ended
    ? timeline.map((e) => e.status)
    : PATH.filter((s) => s !== 'preparing' || done.has('preparing'));

  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => {
        const event = done.get(s);
        const failed = s === 'rejected' || s === 'cancelled';
        const last = i === steps.length - 1;
        return (
          <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
            {!last && (
              <span className={cn('absolute top-7 left-[13px] h-[calc(100%-24px)] w-0.5', event ? 'bg-primary' : 'bg-line')} aria-hidden />
            )}
            <span
              className={cn(
                'z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2',
                failed ? 'border-danger-strong bg-danger-strong text-white' : event ? 'border-primary bg-primary text-white' : 'border-line bg-surface',
              )}
            >
              {failed ? <X className="size-4" aria-hidden /> : event ? <Check className="size-4" aria-hidden /> : null}
            </span>
            <div className="flex flex-col pt-0.5">
              <p className={cn('font-semibold', !event && 'text-muted')}>{ORDER_STATUS_TEXT[s].label}</p>
              {event && (
                <p className="text-sm text-muted">
                  {dateTime(event.at)}
                  {event.by === 'adsapp' && ' · by Adsapp'}
                </p>
              )}
              {event?.reason && <p className="mt-1 text-sm text-ink">“{event.reason}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderLines({
  items,
  subtotal,
  deliveryFee,
  discount,
  coupon,
  total,
}: {
  items: OrderLine[];
} & Pick<CustomerOrder, 'subtotal' | 'deliveryFee' | 'discount' | 'coupon' | 'total'>) {
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {items.map((l, i) => (
          <li key={`${l.itemId ?? ''}/${l.variantId ?? ''}/${i}`} className="flex justify-between gap-3 text-sm">
            <span>
              {l.quantity} × {l.name}
              {l.variantLabel && <span className="text-muted"> · {l.variantLabel}</span>}
            </span>
            <span className="font-medium">{rupees(l.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Items</dt>
          <dd>{rupees(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd>{deliveryFee ? rupees(deliveryFee) : 'Free'}</dd>
        </div>
        {coupon && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted min-w-0">
              Coupon <span className="text-ink font-mono font-semibold">{coupon.code}</span> · {coupon.discountLabel}
              {/* The title often holds the shop's condition ("on bills above ₹999"). */}
              {coupon.title && <span className="block text-xs break-words">{coupon.title}</span>}
            </dt>
            <dd className="shrink-0 font-medium text-success">−{rupees(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-base font-semibold">
          <dt>Total · cash on delivery</dt>
          <dd>{rupees(total)}</dd>
        </div>
      </dl>
    </div>
  );
}
