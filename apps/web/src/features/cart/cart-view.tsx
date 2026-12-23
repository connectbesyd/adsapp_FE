'use client';

import { type PublicDelivery, type SavedLocation } from '@adsapp/shared';
import { Button, Card, cn, EmptyState, Field, FieldError, IconButton, Img, Notice, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Home, Package, ShoppingBag } from '@/components/solid-icons';
import Link from 'next/link';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FULL_WIDTH_ON_PHONE } from '@/components/feed-post';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { type Cart, cartStore, cartSubtotal, lineKey } from '@/lib/cart';
import { applyServerError } from '@/lib/forms';
import { phone as formatPhone, rupees } from '@/lib/format';

/** On phones the cart's cards run edge to edge with thin grey gaps, like the feed (owner, 20 Dec 2026). */
const EDGE_ON_PHONE = cn(FULL_WIDTH_ON_PHONE, 'max-sm:border-0 max-sm:shadow-none');

export interface Totals {
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export interface CheckoutValues {
  addressId: string;
  note: string;
}

/** Fee estimate from the shop's public delivery settings; the server's total wins. */
export function estimateTotals(cart: Cart | null, delivery: PublicDelivery | null): Totals {
  const subtotal = cartSubtotal(cart);
  const free = delivery?.freeDeliveryAbove != null && subtotal >= delivery.freeDeliveryAbove;
  const deliveryFee = delivery && !free ? delivery.fee : 0;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

const checkoutForm = z.object({
  addressId: z.string().min(1, 'Choose where to deliver'),
  note: z.string().max(300),
});

/** Cart and checkout (U-16): one shop, home delivery, cash on delivery. */
export function CartView({
  cart,
  delivery,
  deliveryLoading = false,
  addresses,
  phone,
  serverTotals,
  onPlaceOrder,
}: {
  cart: Cart | null;
  delivery: PublicDelivery | null;
  /** The shop's delivery settings are still loading: don't say it isn't taking orders yet. */
  deliveryLoading?: boolean;
  addresses: SavedLocation[];
  /**
   * The account's verified mobile number, which the shop calls; null until
   * verified (placing the order asks for it first, PHONE_NOT_VERIFIED).
   */
  phone: string | null;
  /** New totals from PRICE_CHANGED: shown and agreed to before ordering again. */
  serverTotals: Totals | null;
  onPlaceOrder: (values: CheckoutValues, expectedTotal: number) => Promise<void>;
}) {
  const form = useForm<CheckoutValues>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(checkoutForm),
    defaultValues: {
      addressId: addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? '',
      note: '',
    },
  });
  const { control, register, handleSubmit, formState } = form;
  // Saved locations usually arrive after the first render: pick the default
  // then, unless the customer already chose one (test report T-2).
  const preferred = addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? '';
  const chosen = useWatch({ control, name: 'addressId' });
  useEffect(() => {
    if (preferred && !addresses.some((a) => a.id === chosen))
      form.setValue('addressId', preferred, { shouldValidate: formState.isSubmitted });
  }, [preferred, chosen, addresses, form, formState.isSubmitted]);
  const estimate = estimateTotals(cart, delivery);
  const totals = serverTotals ?? estimate;

  const submit = handleSubmit(async (v) => {
    try {
      await onPlaceOrder(v, totals.total);
    } catch (e) {
      applyServerError(form, e);
    }
  });

  if (!cart) {
    return (
      <div className="flex flex-col gap-4 sm:gap-6">
        <PageHeader title="Cart" />
        <Card className={EDGE_ON_PHONE}>
          <EmptyState
            icon={<ShoppingBag className="size-6" />}
            title="Your cart is empty"
            body="Shops with home delivery show an Add button on their items."
            action={
              <Link href="/shops" className="text-primary-ink font-semibold hover:underline">
                Find shops near you
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const belowMin = delivery?.minOrderValue != null && estimate.subtotal < delivery.minOrderValue;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2 sm:gap-6">
      <PageHeader
        title="Cart"
        subtitle={
          <>
            From{' '}
            <Link
              href={`/s/${cart.shopSlug}`}
              className="text-primary-ink font-semibold hover:underline"
            >
              {cart.shopName}
            </Link>
          </>
        }
      />

      {!delivery && !deliveryLoading && (
        <Notice tone="warning" title="This shop isn't taking orders right now">
          You can keep the cart and try again later.
        </Notice>
      )}

      <Card className={cn('divide-line flex flex-col divide-y px-4 sm:px-[18px]', EDGE_ON_PHONE)}>
        {cart.lines.map((l) => (
          <div key={lineKey(l)} className="flex items-center gap-3 py-3">
            {l.photoUrl ? (
              <Img src={l.photoUrl} alt="" className="size-14 rounded-[8px] object-cover" />
            ) : (
              <span className="bg-canvas text-muted flex size-14 items-center justify-center rounded-[8px]">
                <Package className="size-5" aria-hidden />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 font-semibold break-words">
                {l.name}
                {l.variantLabel && (
                  <span className="text-muted font-normal"> · {l.variantLabel}</span>
                )}
              </p>
              <p className="text-muted text-sm">{rupees(l.price)} each</p>
            </div>
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={`Quantity of ${l.name}`}
            >
              {/* At 1 the button shows a bin and removes the line: say so. */}
              <IconButton
                label={l.quantity === 1 ? `Remove ${l.name}` : 'One less'}
                size="sm"
                onClick={() => cartStore.setQuantity(lineKey(l), l.quantity - 1)}
              >
                {l.quantity === 1 ? <Trash2 className="size-4" /> : <Minus className="size-4" />}
              </IconButton>
              <span className="w-7 text-center font-semibold" aria-live="polite">
                {l.quantity}
              </span>
              <IconButton
                label="One more"
                size="sm"
                disabled={l.quantity >= 20}
                onClick={() => cartStore.setQuantity(lineKey(l), l.quantity + 1)}
              >
                <Plus className="size-4" />
              </IconButton>
            </div>
          </div>
        ))}
      </Card>

      <Card className={cn('flex flex-col gap-3 p-4 sm:p-[18px]', EDGE_ON_PHONE)}>
        <h2 className="text-[17px] font-extrabold">Deliver to</h2>
        {addresses.length === 0 ? (
          <Notice
            tone="info"
            action={
              <Link href="/profile/locations?add=1" className="font-semibold underline">
                Add address
              </Link>
            }
          >
            Save your address first. Delivery goes to a saved location.
          </Notice>
        ) : (
          <Controller
            control={control}
            name="addressId"
            render={({ field, fieldState }) => (
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">Address</legend>
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className="rounded-field border-field has-checked:border-primary has-checked:bg-primary-soft has-checked:ring-primary has-focus-visible:ring-primary/20 flex min-h-14 cursor-pointer items-start gap-3 border bg-surface p-4 transition-colors has-checked:ring-1 has-focus-visible:ring-4"
                  >
                    <input
                      type="radio"
                      name={field.name}
                      value={a.id}
                      checked={field.value === a.id}
                      onChange={() => field.onChange(a.id)}
                      className="accent-primary mt-1 size-5"
                    />
                    <Home className="text-muted mt-0.5 size-5 shrink-0" aria-hidden />
                    <span className="flex flex-col">
                      <span className="font-bold">{a.label}</span>
                      <span className="text-muted text-sm">
                        {[a.line, a.landmark, a.area, a.pincode].filter(Boolean).join(', ') ||
                          'Address line missing — edit it in your locations'}
                      </span>
                    </span>
                  </label>
                ))}
                {fieldState.error && (
                  <FieldError>
                    {fieldState.error.message}
                  </FieldError>
                )}
                <Link
                  href="/profile/locations?add=1"
                  className="text-primary-ink text-sm font-semibold hover:underline"
                >
                  + Add another address
                </Link>
              </fieldset>
            )}
          />
        )}
        <Field label="Note to the shop" optional error={formState.errors.note?.message}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              maxLength={300}
              placeholder="Ring the bell twice"
              {...register('note')}
            />
          )}
        </Field>
        {phone ? (
          <p className="text-muted text-sm">
            The shop calls you on {formatPhone(phone)} about the delivery.
          </p>
        ) : (
          <Notice tone="info">
            Before your first order we verify your mobile number with a WhatsApp code, so the shop
            can call you.
          </Notice>
        )}
      </Card>

      <Card className={cn('flex flex-col gap-3 p-4 sm:p-[18px]', EDGE_ON_PHONE)}>
        {serverTotals && (
          <Notice tone="warning" title="Prices changed">
            The shop updated some prices. Check the new total and place the order again.
          </Notice>
        )}
        <dl className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Items</dt>
            <dd>{rupees(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd>{totals.deliveryFee ? rupees(totals.deliveryFee) : 'Free'}</dd>
          </div>
          <div className="border-line flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{rupees(totals.total)}</dd>
          </div>
        </dl>
        {belowMin && (
          <p className="text-warning text-sm">
            The shop's minimum order is {rupees(delivery!.minOrderValue!)}. Add{' '}
            {rupees(delivery!.minOrderValue! - estimate.subtotal)} more.
          </p>
        )}
        <p className="text-muted text-sm">
          Pay cash when it arrives. The shop confirms the final total.
        </p>
        <FormError errors={formState.errors} />
        <Button
          type="submit"
          size="lg"
          block
          loading={formState.isSubmitting}
          disabled={addresses.length === 0}
        >
          Place order · {rupees(totals.total)}
        </Button>
      </Card>
    </form>
  );
}
