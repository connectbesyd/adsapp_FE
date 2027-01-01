import { cn } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { type Cart, cartCount, lineKey } from '@/lib/cart';
import { plural, rupees } from '@/lib/format';
import { type Totals } from './totals';

/** Items listed one by one; a longer cart ends with "+ 3 more". */
const LISTED = 4;

/** The bill beside the cart: each item, the coupon, delivery and the total (owner's picture, 30 Dec 2026). */
export function PriceDetails({
  cart,
  totals,
  repriced,
  feeKnown,
  couponCode,
}: {
  cart: Cart;
  totals: Totals;
  /** The totals are the server's new ones, so the cart's own item prices are out of date. */
  repriced: boolean;
  /** False until the shop's delivery settings load, or when it isn't delivering. */
  feeKnown: boolean;
  couponCode: string | null;
}) {
  // "+ 1 more" would take the same room as the item itself.
  const listed = cart.lines.length > LISTED + 1 ? cart.lines.slice(0, LISTED) : cart.lines;
  const more = cart.lines.slice(listed.length);
  return (
    <dl className="flex flex-col gap-2.5 text-sm">
      {repriced ? (
        <Row label={plural(cartCount(cart), 'item')}>{rupees(totals.subtotal)}</Row>
      ) : (
        <>
          {listed.map((l) => (
            <Row
              key={lineKey(l)}
              label={
                <span className="line-clamp-2 break-words">
                  {l.quantity} × {l.name}
                  {l.variantLabel && ` · ${l.variantLabel}`}
                </span>
              }
            >
              {rupees(l.price * l.quantity)}
            </Row>
          ))}
          {more.length > 0 && (
            <Row label={`+ ${more.length} more`}>
              {rupees(more.reduce((sum, l) => sum + l.price * l.quantity, 0))}
            </Row>
          )}
        </>
      )}
      {couponCode && totals.discount > 0 && (
        <Row label="Coupon discount" className="text-success">
          −{rupees(totals.discount)}
        </Row>
      )}
      <Row
        label="Delivery charges"
        className={cn(feeKnown && !totals.deliveryFee && 'text-success')}
      >
        {!feeKnown ? '–' : totals.deliveryFee ? rupees(totals.deliveryFee) : 'Free delivery'}
      </Row>
      <div className="border-line mt-1 flex items-baseline justify-between gap-3 border-t pt-3.5">
        <dt className="text-base font-semibold">Total amount</dt>
        <dd className="text-xl font-extrabold tabular-nums">{rupees(totals.total)}</dd>
      </div>
    </dl>
  );
}

function Row({
  label,
  className,
  children,
}: {
  label: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted min-w-0">{label}</dt>
      <dd className={cn('shrink-0 font-semibold tabular-nums', className)}>{children}</dd>
    </div>
  );
}
