'use client';

import { type Checkout, type VerifyPaymentInput } from '@adsapp/shared';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}
interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', cb: (r: { error: { description?: string } }) => void): void;
}
declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;
function load(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("Razorpay couldn't load. Check your connection."));
    };
    document.body.appendChild(s);
  });
  return loading;
}

/**
 * Opens Razorpay Checkout for a subscription the server created (S-04) and
 * resolves with the three values to send to POST /shop/billing/verify. The
 * browser's word is never trusted: the server checks the signature and reads
 * the subscription back from Razorpay (backend rule 11).
 */
export async function payWithRazorpay(c: Checkout, prefill: { name?: string | null; email?: string | null; contact?: string | null }): Promise<VerifyPaymentInput> {
  await load();
  if (!window.Razorpay) throw new Error("Razorpay couldn't start.");
  return new Promise((resolve, reject) => {
    const outcome = failedAttempts(reject);
    const rzp = new window.Razorpay!({
      key: c.keyId,
      subscription_id: c.razorpaySubscriptionId,
      name: 'Adsapp',
      description: c.description,
      prefill: { name: prefill.name ?? undefined, email: prefill.email ?? undefined, contact: prefill.contact ?? undefined },
      theme: { color: '#3862FD' },
      handler: (r: RazorpayResponse) =>
        resolve({ razorpayPaymentId: r.razorpay_payment_id, razorpaySubscriptionId: r.razorpay_subscription_id, razorpaySignature: r.razorpay_signature }),
      modal: { ondismiss: outcome.dismissed },
    });
    rzp.on('payment.failed', outcome.failed);
    rzp.open();
  });
}

/**
 * A failed attempt leaves Checkout open so the person can retry (another UPI
 * app, another card), and a retry that succeeds calls `handler`. So a failure
 * doesn't settle the promise; it's only reported if they then close Checkout.
 * Rejecting on the first failure dropped a later successful payment, which
 * then never reached the server's verify call.
 */
export function failedAttempts(reject: (e: Error) => void) {
  let lastFailure: string | null = null;
  return {
    failed: (r: { error: { description?: string } }) => {
      lastFailure = r.error.description ?? 'The payment failed.';
    },
    dismissed: () =>
      reject(lastFailure ? new Error(lastFailure) : new DOMException('Payment closed', 'AbortError')),
  };
}

/** A one-time Razorpay order the server created (event post, WhatsApp credits). */
export interface OrderCheckout {
  razorpayOrderId: string;
  keyId: string;
  amount: number;
  currency: 'INR';
  description: string;
}

/** The three values to send to the server's verify endpoint for an order. */
export interface OrderPaymentResult {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

/**
 * Opens Razorpay Checkout for a one-time order. As with subscriptions, the
 * payment only counts once the server has checked the signature.
 */
export async function payOrderWithRazorpay(c: OrderCheckout, prefill: { name?: string | null; email?: string | null; contact?: string | null } = {}): Promise<OrderPaymentResult> {
  await load();
  if (!window.Razorpay) throw new Error("Razorpay couldn't start.");
  return new Promise((resolve, reject) => {
    const outcome = failedAttempts(reject);
    const rzp = new window.Razorpay!({
      key: c.keyId,
      order_id: c.razorpayOrderId,
      amount: c.amount,
      currency: c.currency,
      name: 'Adsapp',
      description: c.description,
      prefill: { name: prefill.name ?? undefined, email: prefill.email ?? undefined, contact: prefill.contact ?? undefined },
      theme: { color: '#3862FD' },
      handler: (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
        resolve({ razorpayOrderId: r.razorpay_order_id, razorpayPaymentId: r.razorpay_payment_id, razorpaySignature: r.razorpay_signature }),
      modal: { ondismiss: outcome.dismissed },
    });
    rzp.on('payment.failed', outcome.failed);
    rzp.open();
  });
}
