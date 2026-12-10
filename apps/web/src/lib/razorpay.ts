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
    const rzp = new window.Razorpay!({
      key: c.keyId,
      subscription_id: c.razorpaySubscriptionId,
      name: 'Adsapp',
      description: c.description,
      prefill: { name: prefill.name ?? undefined, email: prefill.email ?? undefined, contact: prefill.contact ?? undefined },
      theme: { color: '#3862FD' },
      handler: (r: RazorpayResponse) =>
        resolve({ razorpayPaymentId: r.razorpay_payment_id, razorpaySubscriptionId: r.razorpay_subscription_id, razorpaySignature: r.razorpay_signature }),
      modal: { ondismiss: () => reject(new DOMException('Payment closed', 'AbortError')) },
    });
    rzp.on('payment.failed', (r) => reject(new Error(r.error.description ?? 'The payment failed.')));
    rzp.open();
  });
}
