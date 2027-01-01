'use client';

import { errorMessage } from '@adsapp/api';
import {
  packagePriceWithPacks,
  withGst,
  type BillingOverview,
  type CancelReason,
  type PackageFeature,
  type PlanList,
  type PublicPackage,
  type ShopPayment,
  type SubscriptionSummary,
} from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, Notice, UsageMeter } from '@adsapp/ui';
import { Bike, CalendarClock, FileText } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { PackagePicker } from '@/features/business/package-picker';
import { date, rupees } from '@/lib/format';
import { useCanBuy } from '@/lib/native';
import { useNowMinute } from '@/lib/use-now';
import { CancelPlanSheet } from './cancel-plan-sheet';

/**
 * Plan & billing (S-04). A shop has one package (a plan level plus
 * Appointments and/or Delivery). Paying opens Razorpay Checkout; the package
 * starts only after the server verifies the payment (POST /shop/billing/verify).
 * Upgrade or downgrade is the server's call: a downgrade starts when the paid
 * month ends and comes back as `scheduled`. A package that is ending (cancelled
 * here or in the UPI app) offers "Resume", one whose renewal failed "Pay now".
 * In the phone apps nothing is sold or priced here (`useCanBuy`): only the
 * current package, its use and the invoices.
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
  onSubscribe: (packageCode: string, queuePacks: number) => Promise<void>;
  onCancelPlan: (reason: CancelReason | undefined) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const canBuy = useCanBuy();
  const now = useNowMinute();
  const sub = billing.subscription;
  const scheduled = billing.scheduled;
  /** Its first payment hasn't come on the start day: it can be paid by hand. */
  const overdue = !!scheduled?.startsAt && !!now && new Date(scheduled.startsAt).getTime() <= now;
  const failed = sub?.status === 'past_due';
  const ending = !!sub?.cancelAtPeriodEnd && !sub.manual;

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

  function payButton(p: PublicPackage, queuePacks: number, label: string, block = false) {
    // Shown only: the server prices the checkout, and Razorpay shows the amount charged.
    const monthly = withGst(packagePriceWithPacks(p.priceMonthly, queuePacks, plans.queuePack.priceMonthly));
    return (
      <Button
        block={block}
        className={block ? undefined : 'shrink-0 self-start sm:self-auto'}
        loading={busy === p.code}
        disabled={busy !== null}
        onClick={() => void run(p.code, () => onSubscribe(p.code, queuePacks))}
      >
        {label} {rupees(monthly)}/month
      </Button>
    );
  }

  /** "Resume" or "Pay now" beside what it is about; nothing when that package can't be bought here. */
  function payAgain(s: SubscriptionSummary, label: string) {
    const p = plans.packages.find((x) => x.code === s.packageCode);
    return canBuy && billing.paymentsEnabled && p?.buyable ? payButton(p, s.queuePacks, label) : undefined;
  }

  function action(p: PublicPackage, queuePacks: number): React.ReactNode {
    if (p.planCode === 'free') return null;
    const samePackage = p.code === billing.package.code;
    const current = samePackage && queuePacks === billing.queuePacks;
    // The current package can only be bought again to resume one that is set to end,
    // or to pay for one whose renewal failed.
    if (current && !ending && !failed) return null;
    if (!overdue && scheduled?.packageCode === p.code && scheduled.queuePacks === queuePacks)
      return (
        <Badge tone="primary">
          Starts {scheduled.startsAt ? date(scheduled.startsAt) : 'soon'}
        </Badge>
      );
    if (!p.buyable) return null;
    if (!billing.paymentsEnabled) {
      return (
        <Link
          href="/shop/help"
          className="rounded-control bg-primary-soft text-primary-ink hover:bg-primary-soft-hover flex h-11 items-center justify-center font-semibold"
        >
          Contact support to switch
        </Link>
      );
    }
    const label = current ? (failed || overdue ? 'Pay now' : 'Resume') : samePackage ? 'Change queues:' : 'Pay';
    return payButton(p, queuePacks, label, true);
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Plan & billing"
        // Stays (30 Dec 2026): the buttons below show prices without GST.
        subtitle={canBuy ? `Prices are per month plus ${plans.gstPercent}% GST.` : undefined}
      />
      {canBuy && !billing.paymentsEnabled && (
        <Notice tone="info">
          Online payment isn't set up yet. Contact support and we'll switch your package on.
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader title={billing.package.name} action={sub && <SubscriptionBadge sub={sub} />} />
        {sub && ending && overdue ? null : sub ? ( // the notice below says it all
          <SubscriptionLine
            sub={sub}
            action={failed ? payAgain(sub, 'Pay now') : ending && !scheduled ? payAgain(sub, 'Resume') : undefined}
            followed={!!scheduled}
          />
        ) : billing.package.planCode === 'free' ? (
          <p className="text-muted">
            Free listing.{canBuy && ' Offers and coupons need a paid package.'}
          </p>
        ) : (
          <p className="text-muted">Set up by Adsapp — no monthly payment on this account.</p>
        )}
        {scheduled && overdue && (
          <Notice tone="warning" action={payAgain(scheduled, 'Pay now')}>
            The first payment for {scheduled.packageName ?? 'your new package'} was due on{' '}
            {date(scheduled.startsAt!)} and hasn't arrived yet. It is tried again by itself for a few
            days.
          </Notice>
        )}
        {scheduled && !overdue && (
          <Notice tone="info">
            {scheduled.packageName ?? 'Your new package'} starts on{' '}
            {scheduled.startsAt ? date(scheduled.startsAt) : 'the end of this paid month'}
            {scheduled.amount ? ` · ${rupees(scheduled.amount)}/month incl. GST` : ''}. Cancelling
            the plan cancels it too.
          </Notice>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <UsageMeter
            label="Live offers"
            used={billing.usage.offers.used}
            limit={billing.usage.offers.limit}
          />
          <UsageMeter
            label="Coupons on"
            used={billing.usage.coupons.used}
            limit={billing.usage.coupons.limit}
          />
          {billing.usage.banners.limit > 0 && (
            <UsageMeter
              label="Area banners"
              used={billing.usage.banners.used}
              limit={billing.usage.banners.limit}
            />
          )}
          <UsageMeter
            label="Staff logins"
            used={billing.usage.staff.used}
            limit={billing.usage.staff.limit}
          />
          {/* Older API answers may lack these two. */}
          {billing.usage.items && billing.usage.items.limit > 0 && (
            <UsageMeter
              label="Store items"
              used={billing.usage.items.used}
              limit={billing.usage.items.limit}
            />
          )}
          {billing.usage.orders && billing.usage.orders.limit > 0 && (
            <UsageMeter
              label="Orders this month"
              used={billing.usage.orders.used}
              limit={billing.usage.orders.limit}
            />
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FeatureLine
            icon={<Bike className="size-5" aria-hidden />}
            title="Delivery"
            body="Home-delivery orders and store items"
            feature={billing.delivery}
            href="/shop/delivery"
          />
          <FeatureLine
            icon={<CalendarClock className="size-5" aria-hidden />}
            title="Appointments"
            body="Customers book a token"
            feature={billing.appointments}
          />
        </div>
        {/* A package set to start later charges by itself, so it can always be stopped here. */}
        {(scheduled || (sub && !sub.cancelAtPeriodEnd && !sub.manual)) && (
          <Button
            variant="ghost"
            className="text-danger self-start"
            onClick={() => setConfirm(true)}
          >
            Cancel plan
          </Button>
        )}
      </Card>

      {canBuy && (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Packages</h2>
          <PackagePicker
            plans={plans}
            current={billing.package.code}
            currentPacks={billing.queuePacks}
            action={action}
          />
        </section>
      )}

      <Card className="flex flex-col gap-3 p-4 sm:p-6">
        <CardHeader title="Payments and invoices" />
        {payments.length === 0 ? (
          <p className="text-muted py-4">No payments yet.</p>
        ) : (
          <ul className="divide-line flex flex-col divide-y">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.description}</p>
                  <p className="text-muted text-sm">
                    {date(p.paidAt ?? p.createdAt)} · {rupees(p.amount)} incl. {rupees(p.gstAmount)}{' '}
                    GST{p.method ? ` · ${p.method.toUpperCase()}` : ''}
                  </p>
                  {p.failureReason && <p className="text-danger text-sm">{p.failureReason}</p>}
                </div>
                <Badge
                  tone={
                    p.status === 'paid' ? 'success' : p.status === 'failed' ? 'danger' : 'neutral'
                  }
                >
                  {p.status.replace('_', ' ')}
                </Badge>
                {p.invoiceNumber && (
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(p.id)}
                    className="text-primary-ink inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                  >
                    <FileText className="size-4" aria-hidden /> {p.invoiceNumber}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CancelPlanSheet
        open={confirm}
        billing={billing}
        onClose={() => setConfirm(false)}
        onConfirm={(reason) => run('cancel', () => onCancelPlan(reason))}
      />
    </div>
  );
}

function FeatureLine({
  icon,
  title,
  body,
  feature,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  feature: PackageFeature;
  href?: string;
}) {
  return (
    <div className="rounded-control bg-canvas flex items-start gap-3 p-3">
      <span className="text-muted mt-0.5">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-semibold">
          {title}{' '}
          <Badge tone={feature.active ? 'success' : 'neutral'}>
            {feature.active ? 'On' : 'Not in your package'}
          </Badge>
        </p>
        <p className="text-muted text-sm">
          {body}
          {feature.active && feature.activeUntil ? ` · until ${date(feature.activeUntil)}` : ''}
        </p>
        {feature.active && href && (
          <Link href={href} className="text-primary-ink text-sm font-semibold hover:underline">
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

function SubscriptionLine({
  sub,
  action,
  followed,
}: {
  sub: SubscriptionSummary;
  action?: React.ReactNode;
  /** Another package starts when this one ends, so payments do go on. */
  followed: boolean;
}) {
  const end = sub.currentPeriodEnd ? date(sub.currentPeriodEnd) : '—';
  if (sub.status === 'past_due')
    return (
      <Notice tone="danger" action={action}>
        The last renewal failed. You keep the package until{' '}
        {sub.graceUntil ? date(sub.graceUntil) : end}. The payment is tried again by itself for a few
        days.
      </Notice>
    );
  if (sub.cancelAtPeriodEnd && !sub.manual && !followed)
    return (
      <Notice tone="warning" action={action}>
        Ends on {end}, and no more payments are taken.
        {action && ` Resume to keep it: the next payment is on ${end}.`}
      </Notice>
    );
  return (
    <p className="text-muted text-sm">
      {sub.manual || sub.cancelAtPeriodEnd ? `Ends on ${end}.` : `Renews on ${end} · ${rupees(sub.amount)}/month incl. GST.`}
    </p>
  );
}
