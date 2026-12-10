'use client';

import { errorMessage } from '@adsapp/api';
import { type BillingOverview, type PackageFeature, type PlanList, type PublicPackage, type ShopPayment, type SubscriptionSummary } from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, ConfirmDialog, Notice, UsageMeter } from '@adsapp/ui';
import { Bike, CalendarClock, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { PackageGroups } from '@/features/business/business-view';
import { date, rupees } from '@/lib/format';

/**
 * Plan & billing (S-04). A shop has one package (a plan level plus
 * Appointments and/or Delivery). Paying opens Razorpay Checkout; the package
 * starts only after the server verifies the payment (POST /shop/billing/verify).
 * Upgrade or downgrade is the server's call: a downgrade starts when the paid
 * month ends and comes back as `scheduled`.
 */
export function BillingView({
  billing,
  plans,
  payments,
  onOpenInvoice,
  onSubscribe,
  onCancelPlan,
}: {
  billing: BillingOverview;
  plans: PlanList;
  payments: ShopPayment[];
  /** Invoices are HTML behind the session token, so they open through the client. */
  onOpenInvoice: (paymentId: string) => void;
  onSubscribe: (packageCode: string) => Promise<void>;
  onCancelPlan: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const sub = billing.subscription;
  const scheduled = billing.scheduled;

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
      setConfirm(false);
    }
  }

  function action(p: PublicPackage): React.ReactNode {
    if (p.planCode === 'free') return null;
    const current = p.code === billing.package.code;
    // The current package can only be bought again to resume one that is set to end.
    if (current && !(sub?.cancelAtPeriodEnd && !sub.manual)) return null;
    if (scheduled?.packageCode === p.code) return <Badge tone="primary">Starts {scheduled.startsAt ? date(scheduled.startsAt) : 'soon'}</Badge>;
    if (!p.buyable) return null;
    if (!billing.paymentsEnabled) {
      return (
        <Link href="/shop/help" className="flex h-11 items-center justify-center rounded-control bg-primary-soft font-semibold text-primary-ink hover:bg-[#d9e2ff]">
          Contact support to switch
        </Link>
      );
    }
    return (
      <Button block loading={busy === p.code} disabled={busy !== null} onClick={() => void run(p.code, () => onSubscribe(p.code))}>
        {current ? 'Resume' : 'Pay'} {rupees(p.priceWithGst)}/month
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Plan & billing" subtitle={`Prices are per month plus ${plans.gstPercent}% GST.`} />
      {!billing.paymentsEnabled && <Notice tone="info">Online payment isn't set up yet. Contact support and we'll switch your package on.</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader title={billing.package.name} action={sub && <SubscriptionBadge sub={sub} />} />
        {sub ? (
          <SubscriptionLine sub={sub} />
        ) : billing.package.planCode === 'free' ? (
          <p className="text-muted">Free listing. Offers and coupons need a paid package.</p>
        ) : (
          <p className="text-muted">Set up by Adsapp — no monthly payment on this account.</p>
        )}
        {scheduled && (
          <Notice tone="info">
            {scheduled.packageName ?? 'Your new package'} starts on {scheduled.startsAt ? date(scheduled.startsAt) : 'the end of this paid month'}
            {scheduled.amount ? ` · ${rupees(scheduled.amount)}/month incl. GST` : ''}. Cancelling the plan cancels it too.
          </Notice>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <UsageMeter label="Live offers" used={billing.usage.offers.used} limit={billing.usage.offers.limit} />
          <UsageMeter label="Coupons on" used={billing.usage.coupons.used} limit={billing.usage.coupons.limit} />
          {billing.usage.banners.limit > 0 && <UsageMeter label="Area banners" used={billing.usage.banners.used} limit={billing.usage.banners.limit} />}
          <UsageMeter label="Staff logins" used={billing.usage.staff.used} limit={billing.usage.staff.limit} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FeatureLine icon={<Bike className="size-5" aria-hidden />} title="Delivery" body="Home-delivery orders and store items" feature={billing.delivery} href="/shop/delivery" />
          <FeatureLine icon={<CalendarClock className="size-5" aria-hidden />} title="Appointments" body="Customers book a token" feature={billing.appointments} />
        </div>
        {sub && !sub.cancelAtPeriodEnd && !sub.manual && (
          <Button variant="ghost" className="self-start text-danger" onClick={() => setConfirm(true)}>
            Cancel plan
          </Button>
        )}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="px-4 text-lg font-semibold sm:px-0">Packages</h2>
        <PackageGroups plans={plans} current={billing.package.code} action={action} />
      </section>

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
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Cancel your plan?"
        body={`It won't renew. You keep it until the end of the paid month, then drop to Free: live offers pause${billing.delivery.active ? ', orders stop' : ''}${billing.appointments.active ? ', new bookings stop' : ''}.${scheduled ? ' The package set to start later is cancelled too.' : ''}`}
        confirmLabel="Cancel it"
        tone="danger"
        loading={busy !== null}
        onConfirm={() => void run('cancel', onCancelPlan)}
      />
    </div>
  );
}

function FeatureLine({ icon, title, body, feature, href }: { icon: React.ReactNode; title: string; body: string; feature: PackageFeature; href?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-control bg-canvas p-3">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-semibold">
          {title} <Badge tone={feature.active ? 'success' : 'neutral'}>{feature.active ? 'On' : 'Not in your package'}</Badge>
        </p>
        <p className="text-sm text-muted">
          {body}
          {feature.active && feature.activeUntil ? ` · until ${date(feature.activeUntil)}` : ''}
        </p>
        {feature.active && href && (
          <Link href={href} className="text-sm font-semibold text-primary-ink hover:underline">
            Settings
          </Link>
        )}
      </div>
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
  if (sub.status === 'past_due') return <Notice tone="danger">The last renewal failed. You keep the package until {sub.graceUntil ? date(sub.graceUntil) : end}; update your payment in Razorpay.</Notice>;
  return (
    <p className="text-sm text-muted">
      {sub.cancelAtPeriodEnd || sub.manual ? `Ends on ${end}.` : `Renews on ${end} · ${rupees(sub.amount)}/month incl. GST.`}
    </p>
  );
}
