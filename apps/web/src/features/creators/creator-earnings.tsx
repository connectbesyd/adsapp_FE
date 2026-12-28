import { CREATOR_EARNINGS, type CreatorDashboard, type CreatorEarningStatus, type CreatorPayout } from '@adsapp/shared';
import { Badge, Card } from '@adsapp/ui';
import { IndianRupee } from 'lucide-react';
import { date, rupees } from '@/lib/format';

const n = (v: number) => v.toLocaleString('en-IN');

const EARNING_TONE: Record<CreatorEarningStatus, 'warning' | 'success' | 'neutral'> = {
  pending: 'warning',
  earned: 'success',
  cancelled: 'neutral',
};
const EARNING_LABEL: Record<CreatorEarningStatus, string> = {
  pending: 'Pending',
  earned: 'Earned',
  cancelled: 'Refunded',
};

/** Money from shops that joined with the code and paid their first package (22 Dec 2026). */
export function CreatorEarnings({ earnings }: { earnings: CreatorDashboard['earnings'] }) {
  const none = earnings.recent.length === 0;
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <IndianRupee className="text-success size-5" aria-hidden />
        <h2 className="font-semibold">Money from shops</h2>
      </div>
      <p className="text-muted text-sm">
        {earnings.percent > 0
          ? `When a shop lists its business with your code and buys its first package, you get ${earnings.percent}% of that payment (before GST).`
          : 'Shops that join with your code bring no money share right now.'}{' '}
        {!none &&
          `A share stays pending for ${CREATOR_EARNINGS.HOLD_HOURS} hours after the shop pays, and is taken back if the shop gets a refund.`}
      </p>
      <div className="grid grid-cols-3 gap-2">
        <MoneyTotal label="Earned" value={rupees(earnings.earned)} />
        <MoneyTotal label="Pending" value={rupees(earnings.pending)} />
        <MoneyTotal label="Shops paid" value={n(earnings.shops)} />
      </div>
      {/* An API older than the web app doesn't send what was paid yet. */}
      {earnings.paid !== undefined && earnings.due !== undefined && earnings.earned > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <MoneyTotal label="Sent to your bank" value={rupees(earnings.paid)} />
            <MoneyTotal label="Still to come" value={rupees(Math.max(0, earnings.due))} />
          </div>
          <p className="text-muted text-sm">Paid once a month by bank transfer. The Adsapp team asks you for your bank details.</p>
        </>
      )}
      {!!earnings.payouts?.length && <Payouts payouts={earnings.payouts} />}
      {!none && !!earnings.payouts?.length && <h3 className="text-sm font-semibold">Shops</h3>}
      {!none && (
        <ul className="divide-line divide-y">
          {earnings.recent.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{e.shopName}</p>
                <p className="text-muted text-xs">
                  {date(e.paidAt)} · {e.percent}% of {rupees(e.baseAmount)}
                  {e.pendingUntil && ` · earned on ${date(e.pendingUntil)}`}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-0.5">
                <span className="font-semibold tabular-nums">{rupees(e.amount)}</span>
                <Badge tone={EARNING_TONE[e.status]}>{EARNING_LABEL[e.status]}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Bank transfers to this creator, newest first (28 Dec 2026). */
function Payouts({ payouts }: { payouts: CreatorPayout[] }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-sm font-semibold">Payments to you</h3>
      <ul className="divide-line divide-y">
        {payouts.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{date(p.paidOn)}</p>
              <p className="text-muted text-xs break-all">Bank reference {p.reference}</p>
            </div>
            <span className="shrink-0 font-semibold tabular-nums">{rupees(p.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MoneyTotal({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-subtle rounded-control px-3 py-2.5">
      <p className="text-muted text-xs font-semibold">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
