'use client';

import { errorMessage } from '@adsapp/api';
import { type BillingOverview, type PaidPlanCode, type PlanList, type ShopPayment, type SubscriptionSummary } from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, ConfirmDialog, Notice, UsageMeter } from '@adsapp/ui';
import { Bike, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { PlanCard } from '@/features/business/business-view';
import { date, rupees } from '@/lib/format';

/**
 * Plan & billing (S-04). Paying opens Razorpay Checkout; the plan starts only
 * after the server verifies the payment (POST /shop/billing/verify).
 */
export function BillingView({
  billing,
  plans,
  payments,
  onOpenInvoice,
  onSubscribe,
  onBuyAddon,
  onCancelPlan,
  onCancelAddon,
}: {
  billing: BillingOverview;
  plans: PlanList;
  payments: ShopPayment[];
  /** Invoices are HTML behind the session token, so they open through the client. */
  onOpenInvoice: (paymentId: string) => void;
  onSubscribe: (plan: PaidPlanCode) => Promise<void>;
  onBuyAddon: () => Promise<void>;
  onCancelPlan: () => Promise<void>;
  onCancelAddon: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'plan' | 'addon' | null>(null);
  const sub = billing.subscription;
  const addon = billing.deliveryAddon;

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Plan & billing" subtitle={`Prices are per month plus ${plans.gstPercent}% GST.`} />
      {!billing.paymentsEnabled && <Notice tone="info">Online payment isn't set up yet. Contact support and we'll switch your plan on.</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader title={`${billing.plan.name} plan`} action={sub && <SubscriptionBadge sub={sub} />} />
        {sub ? (
          <SubscriptionLine sub={sub} />
        ) : billing.plan.code === 'free' ? (
          <p className="text-muted">Free listing. Offers and coupons need a paid plan.</p>
        ) : (
          <p className="text-muted">Set up by Adsapp — no monthly payment on this account.</p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <UsageMeter label="Live offers" used={billing.usage.offers.used} limit={billing.usage.offers.limit} />
          <UsageMeter label="Coupons on" used={billing.usage.coupons.used} limit={billing.usage.coupons.limit} />
          <UsageMeter label="Staff logins" used={billing.usage.staff.used} limit={billing.usage.staff.limit} />
        </div>
        {sub && !sub.cancelAtPeriodEnd && !sub.manual && (
          <Button variant="ghost" className="self-start text-danger" onClick={() => setConfirm('plan')}>
            Cancel plan
          </Button>
        )}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="px-4 text-lg font-semibold sm:px-0">Plans</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.plans.map((p) => {
            const current = p.code === billing.plan.code;
            return (
              <PlanCard
                key={p.code}
                plan={p}
                current={current}
                highlight={p.code === 'premium' && !current}
                action={
                  p.code !== 'free' &&
                  !current &&
                  (billing.paymentsEnabled ? (
                    <Button block loading={busy === p.code} onClick={() => void run(p.code, () => onSubscribe(p.code as PaidPlanCode))}>
                      Pay {rupees(p.priceWithGst)}/month
                    </Button>
                  ) : (
                    <Link href="/shop/help" className="flex h-11 items-center justify-center rounded-control bg-primary-soft font-semibold text-primary-ink hover:bg-[#d9e2ff]">
                      Contact support to switch
                    </Link>
                  ))
                }
              />
            );
          })}
        </div>
      </section>

      <Card className="flex flex-col gap-3 p-4 sm:p-6">
        <CardHeader title="Delivery add-on" action={<Badge tone={addon.active ? 'success' : 'neutral'}>{addon.active ? 'Active' : 'Off'}</Badge>} />
        <p className="flex items-start gap-2 text-[15px] text-muted">
          <Bike className="mt-0.5 size-5 shrink-0" aria-hidden />
          Take home-delivery orders and list store items. Separate from your plan — changing the plan never ends it. {rupees(addon.priceWithGst)}/month incl. GST.
        </p>
        {addon.subscription && <SubscriptionLine sub={addon.subscription} />}
        <div className="flex gap-2">
          {!addon.active &&
            addon.availableOnPlan &&
            (billing.paymentsEnabled ? (
              <Button loading={busy === 'addon'} onClick={() => void run('addon', onBuyAddon)}>
                Buy the add-on
              </Button>
            ) : (
              <Link href="/shop/help" className="inline-flex h-11 items-center rounded-control bg-primary-soft px-4 font-semibold text-primary-ink hover:bg-[#d9e2ff]">
                Contact support to buy it
              </Link>
            ))}
          {addon.subscription && !addon.subscription.cancelAtPeriodEnd && !addon.subscription.manual && (
            <Button variant="ghost" className="text-danger" onClick={() => setConfirm('addon')}>
              Cancel add-on
            </Button>
          )}
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-4 sm:p-6">
        <CardHeader title="Payments and invoices" />
        {payments.length === 0 ? (
          <p className="py-4 text-muted">No payments yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.description}</p>
                  <p className="text-sm text-muted">
                    {date(p.paidAt ?? p.createdAt)} · {rupees(p.amount)} incl. {rupees(p.gstAmount)} GST{p.method ? ` · ${p.method.toUpperCase()}` : ''}
                  </p>
                  {p.failureReason && <p className="text-sm text-danger">{p.failureReason}</p>}
                </div>
                <Badge tone={p.status === 'paid' ? 'success' : p.status === 'failed' ? 'danger' : 'neutral'}>{p.status.replace('_', ' ')}</Badge>
                {p.invoiceNumber && (
                  <button type="button" onClick={() => onOpenInvoice(p.id)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-ink hover:underline">
                    <FileText className="size-4" aria-hidden /> {p.invoiceNumber}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'plan' ? 'Cancel your plan?' : 'Cancel the Delivery add-on?'}
        body={confirm === 'plan' ? "It won't renew. You keep it until the end of the paid month, then drop to Free and live offers pause." : "It won't renew. Orders stop at the end of the paid month; your items and settings are kept."}
        confirmLabel="Cancel it"
        tone="danger"
        loading={busy !== null}
        onConfirm={() => void run(confirm ?? '', confirm === 'plan' ? onCancelPlan : onCancelAddon)}
      />
    </div>
  );
}

function SubscriptionBadge({ sub }: { sub: SubscriptionSummary }) {
  if (sub.status === 'past_due') return <Badge tone="danger">Payment failed</Badge>;
  if (sub.cancelAtPeriodEnd) return <Badge tone="warning">Ends soon</Badge>;
  return <Badge tone="success">{sub.manual ? 'Given by Adsapp' : 'Renews monthly'}</Badge>;
}

function SubscriptionLine({ sub }: { sub: SubscriptionSummary }) {
  const end = sub.currentPeriodEnd ? date(sub.currentPeriodEnd) : '—';
  if (sub.status === 'past_due') return <Notice tone="danger">The last renewal failed. You keep the plan until {sub.graceUntil ? date(sub.graceUntil) : end}; update your payment in Razorpay.</Notice>;
  return (
    <p className="text-sm text-muted">
      {sub.cancelAtPeriodEnd || sub.manual ? `Ends on ${end}.` : `Renews on ${end} · ${rupees(sub.amount)}/month incl. GST.`}
    </p>
  );
}
