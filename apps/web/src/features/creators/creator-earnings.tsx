import { CREATOR_EARNINGS, type CreatorDashboard, type CreatorEarningStatus } from '@adsapp/shared';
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

function MoneyTotal({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-subtle rounded-control px-3 py-2.5">
      <p className="text-muted text-xs font-semibold">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
