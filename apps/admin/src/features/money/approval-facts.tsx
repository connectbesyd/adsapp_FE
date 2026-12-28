import { type Approval, type ApprovalTarget, RECOVERY_PROOF_LABELS } from '@adsapp/shared';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { BadgeCheck, CalendarDays, Clock, CreditCard, FileText, Flag, Phone, Receipt, Sparkles, Store, UserRound } from '@/components/icons';
import { words } from '@/components/status';
import { InfoRow } from '@/components/tiles';
import { When } from '@/components/when';
import { ago, date, phone, plural, rupees } from '@/lib/format';

const link = 'text-primary-ink hover:underline';
const Sub = ({ children }: { children: ReactNode }) => <span className="text-muted block font-normal">{children}</span>;

/** What is left of the payment, or the part asked for. */
function refundAmount(t: ApprovalTarget): number | null {
  if (!t.payment) return null;
  return t.change.refund ?? t.payment.amount - t.payment.refundedAmount;
}

const CHANGE_ICON: Record<Approval['type'], typeof Receipt> = { refund: Receipt, remove_content: Flag, extend_subscription: CalendarDays, cancel_subscription: CalendarDays, change_phone: Phone };

/** Somebody used the account this lately: the person who asks may not be the one who has it. */
const RECENT_MS = 7 * 86_400_000;

/** What approving does, in one line; null when the panel can't tell (an older API, or the thing is gone). */
export function approvalChange(a: Approval): string | null {
  const t = a.target;
  if (!t) return null;
  const until = t.subscription?.until ? date(t.subscription.until) : null;
  switch (a.type) {
    case 'refund': {
      const amount = refundAmount(t);
      return amount === null ? null : `${rupees(amount)} goes back${t.payment!.razorpayPaymentId ? ' through Razorpay' : ''}`;
    }
    case 'extend_subscription':
      return t.change.days === null ? null : `${plural(t.change.days, 'more day')}${t.change.newUntil ? `, until ${date(t.change.newUntil)}` : ''}`;
    case 'cancel_subscription':
      return t.change.atPeriodEnd ? `The package ends${until ? ` on ${until}` : ' with the paid month'}` : 'The package ends at once, without a refund';
    case 'remove_content':
      if (t.change.eventAction === 'pause') return 'The event is paused';
      if (t.change.suspend) return `The ${a.targetType} is suspended until a manager restores it`;
      return `The ${a.targetType} is removed${t.change.blockPoster ? ' and its poster can’t post events any more' : ''}`;
    case 'change_phone':
      return t.change.phone ? `${phone(t.change.phone)} becomes the account’s number, and it is logged out everywhere` : null;
  }
}

/** The shop, the payment or package and the dates a request is about, each opening its page (A-15). */
export function ApprovalFacts({ approval: a }: { approval: Approval }) {
  const t = a.target;
  const change = approvalChange(a);
  if (t === null) return <p className="text-muted text-sm">What this was about is gone, so there are no details to show.</p>;
  if (!t) return null;
  const p = t.payment;
  const s = t.subscription;
  const who = t.account;
  const usedLately = who?.lastActiveAt && new Date(a.createdAt).getTime() - new Date(who.lastActiveAt).getTime() < RECENT_MS;
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
      {change && (
        <InfoRow icon={CHANGE_ICON[a.type]} label={a.status === 'pending' ? 'If you approve' : 'Asked for'} className="sm:col-span-2">
          <span className="text-[15px]">{change}</span>
        </InfoRow>
      )}
      {who && (
        <>
          <InfoRow icon={UserRound} label="Account">
            <Link href={`/users/${who.id}`} className={link}>
              {who.name ?? 'No name'}
            </Link>
            <Sub>
              {words(who.role)} since {date(who.createdAt)} · {plural(who.orders, 'order')} · {plural(who.coupons, 'coupon')}
            </Sub>
          </InfoRow>
          <InfoRow icon={Phone} label="Number now">
            <span className="tabular-nums">{phone(who.phone) || '—'}</span>
            <Sub>{who.hasEmail ? 'Has an email too, so they could log in with that.' : 'No email on the account.'}</Sub>
          </InfoRow>
          <InfoRow icon={BadgeCheck} label="What they proved" className={who.lastActiveAt ? undefined : 'sm:col-span-2'}>
            {(t.change.proofs ?? []).map((p) => RECOVERY_PROOF_LABELS[p]).join(' · ') || '—'}
          </InfoRow>
          {who.lastActiveAt && (
            <InfoRow icon={Clock} label="Last used">
              <When>{ago(who.lastActiveAt)}</When>
              {a.status === 'pending' && usedLately && <span className="text-warning block">Used just before this was asked. Call the old number first.</span>}
            </InfoRow>
          )}
        </>
      )}
      {t.shop && (
        <InfoRow icon={Store} label="Shop">
          <Link href={`/shops/${t.shop.id}`} className={link}>
            {t.shop.name}
          </Link>
        </InfoRow>
      )}
      {t.poster && (
        <InfoRow icon={UserRound} label={p ? 'Paid by' : 'Posted by'}>
          <Link href={`/users/${t.poster.id}`} className={link}>
            {t.poster.name ?? 'No name'}
          </Link>
        </InfoRow>
      )}
      {t.title && (
        <InfoRow icon={a.targetType === 'event' ? Sparkles : FileText} label={p ? 'Event' : words(a.targetType)}>
          {t.title}
        </InfoRow>
      )}
      {p && (
        <InfoRow icon={CreditCard} label="Payment">
          <span className="tabular-nums">{rupees(p.amount)}</span>
          {p.paidAt && ` on ${date(p.paidAt)}`}
          <Sub>
            {[p.packageName, p.invoiceNumber && `invoice ${p.invoiceNumber}`, p.refundedAmount > 0 && `${rupees(p.refundedAmount)} already refunded`].filter(Boolean).join(' · ')}
            {p.razorpayPaymentId && <span className="block font-mono text-xs break-all">{p.razorpayPaymentId}</span>}
          </Sub>
        </InfoRow>
      )}
      {s && (
        <InfoRow icon={CreditCard} label="Package now">
          {s.packageName}
          <Sub>
            {[s.amount > 0 ? `${rupees(s.amount)} a month` : 'given, no payment', !['active', 'past_due'].includes(s.status) ? words(s.status) : s.until && `${s.renews ? 'renews' : 'ends'} ${date(s.until)}`].filter(Boolean).join(' · ')}
          </Sub>
        </InfoRow>
      )}
    </dl>
  );
}
