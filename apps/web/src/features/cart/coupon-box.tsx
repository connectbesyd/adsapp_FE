'use client';

import { errorMessage } from '@adsapp/api';
import { type OrderCoupon, type WalletCoupon } from '@adsapp/shared';
import { Button, Card, cn, Field, IconButton, Input } from '@adsapp/ui';
import { ChevronDown, X } from 'lucide-react';
import { useState } from 'react';
import { TicketPercent } from '@/components/solid-icons';
import { minBillNote } from '@/features/coupons/min-bill';
import { rupees } from '@/lib/format';
import { type CouponBlock } from './totals';

/**
 * "Coupons" beside the cart (owner, 30 Dec 2026): type a code, or tap one of your coupons from
 * this shop. The server checks the code; it is used up only when the order is placed.
 */
export function CouponBox({
  coupon,
  block,
  mine,
  onApply,
  onRemove,
  className,
}: {
  /** The coupon on this cart. */
  coupon: OrderCoupon | null;
  /** Why it takes nothing off yet: it is for other items, or the cart is under its minimum bill. */
  block: CouponBlock | null;
  /** The customer's unused coupons from this shop. */
  mine: WalletCoupon[];
  onApply: (code: string) => Promise<void>;
  onRemove: () => void;
  className?: string;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A longer list stays closed, so "Place order" under it is still on the screen.
  const [open, setOpen] = useState(false);

  async function apply(value: string) {
    if (busy) return;
    if (!value.trim()) {
      setError('Enter a coupon code.');
      return;
    }
    setBusy(value);
    setError(null);
    try {
      await onApply(value);
      setCode('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className={cn('flex flex-col gap-3 p-4 sm:p-[18px]', className)}>
      <h2 className="text-[17px] font-extrabold">Coupons</h2>
      {coupon ? (
        <>
          <div className="border-line rounded-control flex items-center gap-3 border py-1.5 pr-1.5 pl-3.5">
            <TicketPercent className="text-accent-strong size-5 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-success font-mono font-bold">{coupon.code}</p>
              <p className="text-muted truncate text-xs">
                {coupon.discountLabel} · {coupon.title}
              </p>
            </div>
            <IconButton label={`Remove coupon ${coupon.code}`} tone="plain" onClick={onRemove}>
              <X className="size-4" />
            </IconButton>
          </div>
          {block && (
            <p role="status" className="text-warning text-sm">
              {block.reason === 'items'
                ? `This coupon is only for ${block.names.join(', ')}. Add it to your cart to use the coupon.`
                : `Add ${rupees(block.short)} more to use this coupon. It works on bills of ${rupees(block.minBill)} or more.`}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="flex items-start gap-2">
            <Field error={error ?? undefined} className="min-w-0 flex-1">
              {(p) => (
                <Input
                  {...p}
                  aria-label="Coupon code"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={(e) => {
                    // Enter here checks the code; it must not place the order.
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    void apply(code);
                  }}
                  placeholder="Enter coupon code"
                  maxLength={20}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="done"
                  className="uppercase placeholder:normal-case"
                />
              )}
            </Field>
            <Button
              variant="soft"
              className="h-13"
              loading={busy !== null && busy === code}
              onClick={() => void apply(code)}
            >
              Apply
            </Button>
          </div>
          {mine.length > 1 && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="text-primary-ink flex min-h-8 items-center gap-1.5 self-start text-sm font-semibold hover:underline pointer-coarse:min-h-11"
            >
              {open ? 'Hide your coupons' : `You have ${mine.length} coupons from this shop`}
              <ChevronDown
                className={cn('size-4 transition-transform', open && 'rotate-180')}
                aria-hidden
              />
            </button>
          )}
          {(mine.length === 1 || (mine.length > 1 && open)) && (
            <ul aria-label="Your coupons from this shop" className="flex flex-col gap-2">
              {mine.map((c) => (
                <li
                  key={c.claimId}
                  className="bg-canvas rounded-control flex items-center gap-3 py-2 pr-2 pl-3.5"
                >
                  <TicketPercent className="text-accent-strong size-5 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {c.offer.discountLabel}
                    </span>
                    <span className="text-muted block truncate text-xs">
                      {[minBillNote(c.offer.minBill, c.offer.title), c.offer.title]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <Button
                    variant="link"
                    size="sm"
                    aria-label={`Use coupon ${c.offer.discountLabel}, ${c.offer.title}`}
                    loading={busy === c.code}
                    onClick={() => void apply(c.code)}
                  >
                    Use
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
