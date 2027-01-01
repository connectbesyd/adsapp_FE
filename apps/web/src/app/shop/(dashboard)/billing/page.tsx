'use client';

import { isApiError } from '@adsapp/api';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { toast } from 'sonner';
import { BillingView } from '@/features/shop-settings/billing-view';
import { date } from '@/lib/format';
import { payWithRazorpay } from '@/lib/razorpay';
import { useUserSession } from '@/lib/session';
import { useBilling, useBillingActions, usePayments, usePlans } from '@/queries/shop';

/** Plan & billing (S-04). Owner only. */
export default function BillingPage() {
  const billing = useBilling();
  const plans = usePlans();
  const payments = usePayments();
  const actions = useBillingActions();
  const owner = useUserSession().user;

  async function pay(packageCode: string, queuePacks: number) {
    const checkout = await actions.checkout(packageCode, queuePacks);
    try {
      const proof = await payWithRazorpay(checkout, { name: owner?.name, email: owner?.email, contact: owner?.phone });
      const { scheduled } = await actions.verify(proof);
      // A resume or a lower package: autopay is set up, and the money is taken on its first day.
      toast.success(
        scheduled?.id === checkout.subscriptionId && scheduled.startsAt
          ? `Autopay is set up. The first payment is on ${date(scheduled.startsAt)}`
          : 'Payment confirmed',
      );
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // closed Checkout
      if (isApiError(e)) throw e;
      throw e instanceof Error ? e : new Error('The payment failed.');
    }
  }

  if (billing.isPending || plans.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (billing.isError || plans.isError) {
    // Retry whichever failed (the packages list fails on its own too).
    return <Card><ErrorState onRetry={() => void Promise.all([billing.isError && billing.refetch(), plans.isError && plans.refetch()])} /></Card>;
  }
  return (
    <BillingView
      billing={billing.data}
      plans={plans.data}
      payments={payments.data?.payments ?? []}
      onOpenInvoice={(id) => void actions.openInvoice(id).catch(() => toast.error("The invoice couldn't open"))}
      onSubscribe={pay}
      onCancelPlan={async (reason) => {
        const running = billing.data.subscription;
        await actions.cancelPlan(reason);
        toast.success(
          running && running.status !== 'past_due'
            ? 'Plan cancelled. It stays on until the paid month ends'
            : 'Plan cancelled. No more payments are taken',
        );
      }}
    />
  );
}
