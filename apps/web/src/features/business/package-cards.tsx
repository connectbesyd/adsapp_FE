import {
  packagePriceWithPacks,
  packageRank,
  PLAN_RANK,
  type PlanList,
  type PublicPackage,
  QUEUE_PACK_SIZE,
  queueLimitWithPacks,
  withGst,
} from '@adsapp/shared';
import { Badge, Card, cn } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { rupees } from '@/lib/format';

/** The packages on sale, grouped under their plan level (lowest first). */
export function PackageGroups({
  plans,
  current,
  action,
}: {
  plans: PlanList;
  /** The shop's package code (billing screen). */
  current?: string;
  action?: (p: PublicPackage) => React.ReactNode;
}) {
  // "Most reach" goes on one package only: the cheapest with priority in the feed (UX P1-6).
  const mostReach = plans.packages
    .filter((p) => p.priorityRanking && p.code !== current)
    .sort((a, b) => packageRank(a) - packageRank(b))[0]?.code;
  const levels = [...plans.plans].sort((a, b) => PLAN_RANK[a.code] - PLAN_RANK[b.code]);
  return (
    <div className="flex flex-col gap-6">
      {levels.map((level) => {
        const packages = plans.packages
          .filter((p) => p.planCode === level.code)
          .sort((a, b) => packageRank(a) - packageRank(b));
        if (packages.length === 0) return null;
        return (
          <div key={level.code} className="flex flex-col gap-3">
            <h3 className="text-base font-semibold">{level.name}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {packages.map((p) => (
                <PackageCard
                  key={p.code}
                  pkg={p}
                  current={p.code === current}
                  highlight={p.code === mostReach}
                  action={action?.(p)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** What a package gives, one line each; `queuePacks` extra queues are counted in. */
export function packageFeatures(pkg: PublicPackage, queuePacks = 0): string[] {
  const queues = queueLimitWithPacks(pkg, queuePacks);
  return [
    pkg.maxOffers ? `${pkg.maxOffers} live offer posts` : 'Shop listing only',
    pkg.maxCoupons ? `${pkg.maxCoupons} coupons at a time` : null,
    pkg.maxBanners ? `${pkg.maxBanners} offer banners in the area` : null,
    pkg.maxShopVideos
      ? `${pkg.maxShopVideos} shop ${pkg.maxShopVideos === 1 ? 'video' : 'videos'}`
      : null,
    pkg.notifyFollowers ? 'Followers notified of new offers' : null,
    pkg.allInsights ? 'All insights charts' : 'Visitors and followers charts',
    pkg.maxStaff
      ? `Owner + ${pkg.maxStaff} staff ${pkg.maxStaff === 1 ? 'login' : 'logins'}`
      : 'Owner login',
    pkg.priorityRanking ? 'Priority in the feed' : null,
    pkg.premiumBadge ? 'Premium label on your posts' : null,
    pkg.includesAppointments
      ? `Appointments: customers book a token${queues > 1 ? ` (${queues} queues)` : ''}`
      : null,
    pkg.includesDelivery
      ? pkg.maxItems
        ? `Home delivery: ${pkg.maxItems.toLocaleString('en-IN')} store items with photos`
        : 'Home-delivery orders and store items'
      : null,
    pkg.includesDelivery && pkg.maxOrdersMonthly
      ? `Up to ${pkg.maxOrdersMonthly.toLocaleString('en-IN')} orders a month`
      : null,
    pkg.includesDelivery && pkg.whatsappCreditsMonthly
      ? `${pkg.whatsappCreditsMonthly} WhatsApp order alerts a month`
      : null,
  ].filter((f): f is string => Boolean(f));
}

export function PackageCard({
  pkg,
  highlight,
  current,
  action,
  compareTo,
  gstPercent,
  queuePacks = 0,
  queuePackPrice = 0,
}: {
  pkg: PublicPackage;
  highlight?: boolean;
  current?: boolean;
  action?: React.ReactNode;
  /** The shop's package: lines it doesn't have are marked "New". */
  compareTo?: PublicPackage;
  /** Shows the price with GST under the monthly price. */
  gstPercent?: number;
  /** Extra appointment queue packs chosen, each `queuePackPrice` (excl. GST) a month. */
  queuePacks?: number;
  queuePackPrice?: number;
}) {
  const features = packageFeatures(pkg, queuePacks);
  const extra = queuePacks * queuePackPrice;
  const price = packagePriceWithPacks(pkg.priceMonthly, queuePacks, queuePackPrice);
  const had = compareTo ? new Set(packageFeatures(compareTo)) : null;
  const free = pkg.planCode === 'free';
  return (
    <Card className={cn('flex flex-col gap-4 p-5', highlight && 'ring-primary ring-2')}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-base font-semibold">{pkg.name}</h4>
        {current ? (
          <Badge tone="success">Current</Badge>
        ) : (
          highlight && <Badge tone="primary">Most reach</Badge>
        )}
      </div>
      <div>
        {free || pkg.priceMonthly > 0 ? (
          <>
            <p>
              <span className="text-3xl font-semibold tabular-nums">
                {price ? rupees(price) : '₹0'}
              </span>
              <span className="text-muted"> / month{price ? ' + GST' : ''}</span>
            </p>
            {extra > 0 && (
              <p className="text-muted text-sm tabular-nums">
                {rupees(pkg.priceMonthly)} package + {rupees(extra)} for {queuePacks * QUEUE_PACK_SIZE}{' '}
                extra queues
              </p>
            )}
            {gstPercent !== undefined && price > 0 && (
              <p className="text-muted text-sm tabular-nums">
                {rupees(extra > 0 ? withGst(price) : pkg.priceWithGst)} a month with {gstPercent}% GST
              </p>
            )}
          </>
        ) : (
          <p className="text-muted text-base font-semibold">Price coming soon</p>
        )}
      </div>
      <ul className="flex flex-col gap-2 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className="text-success mt-0.5 size-4 shrink-0" aria-hidden />{' '}
            <span className="flex-1">{f}</span>
            {had && !had.has(f) && <Badge tone="primary">New</Badge>}
          </li>
        ))}
      </ul>
      {action && <div className="mt-auto pt-2">{action}</div>}
    </Card>
  );
}
