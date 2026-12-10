import { type PlanList, type PublicPackage } from '@adsapp/shared';
import { Badge, Card, cn } from '@adsapp/ui';
import { BadgeCheck, Bell, ChartLine, Check, QrCode, Store, Timer } from 'lucide-react';
import Link from 'next/link';
import { rupees } from '@/lib/format';

/** "List your business" landing (S-01): why, how, packages, then sign-up. */
export function BusinessView({ plans }: { plans: PlanList | null }) {
  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-primary px-6 py-10 text-white sm:px-10">
          <Badge className="self-start bg-white/15 text-white">For shop owners</Badge>
          <h1 className="max-w-xl text-3xl leading-tight font-semibold sm:text-4xl">Put your shop in front of people nearby</h1>
          <p className="max-w-xl text-[17px] text-white/90">
            Post offers and coupons, get followers who hear about every new deal, take home-delivery orders and see who is interested in your shop.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop/signup" className="inline-flex h-12 items-center rounded-control bg-white px-5 font-semibold text-primary-ink hover:bg-primary-soft">
              Register your shop
            </Link>
            <Link href="/shop/login" className="inline-flex h-12 items-center rounded-control border border-white/40 px-5 font-semibold text-white hover:bg-white/10">
              I already have a shop
            </Link>
          </div>
        </div>
      </Card>

      <Card className="grid gap-6 p-6 sm:grid-cols-3 sm:p-8">
        {[
          { icon: BadgeCheck, title: 'Verify', body: 'Your mobile number and email, by a one-time code. About a minute.' },
          { icon: Store, title: 'Set up', body: 'Name, category, location on the map, timings and WhatsApp. Photos are optional.' },
          { icon: Timer, title: 'Go live', body: 'Tap Publish. Your shop is live an hour later — no approval wait.' },
        ].map((s, i) => (
          <div key={s.title} className="flex flex-col gap-2">
            <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
              <s.icon className="size-5" aria-hidden />
            </span>
            <p className="font-semibold">
              {i + 1}. {s.title}
            </p>
            <p className="text-[15px] text-muted">{s.body}</p>
          </div>
        ))}
      </Card>

      {plans && (
        <section className="flex flex-col gap-4">
          <h2 className="px-4 text-xl font-semibold sm:px-0">Packages</h2>
          <p className="px-4 text-[15px] text-muted sm:px-0">
            Pick one package. Prices are per month plus {plans.gstPercent}% GST. Appointments (token booking) and home-delivery orders come in the packages that include them.
          </p>
          <PackageGroups plans={plans} />
        </section>
      )}

      <Card className="grid gap-6 p-6 sm:grid-cols-3 sm:p-8">
        {[
          { icon: Bell, title: 'Followers hear first', body: 'Every new offer reaches your followers in the app and as a notification.' },
          { icon: QrCode, title: 'Fraud-proof coupons', body: 'Scan the customer’s QR at the counter. Each coupon works once.' },
          { icon: ChartLine, title: 'See what works', body: 'Visitors, followers, coupon claims and buyers on simple charts.' },
        ].map((s) => (
          <div key={s.title} className="flex flex-col gap-2">
            <s.icon className="size-6 text-accent-strong" aria-hidden />
            <p className="font-semibold">{s.title}</p>
            <p className="text-[15px] text-muted">{s.body}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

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
  return (
    <div className="flex flex-col gap-6">
      {plans.plans.map((level) => {
        const packages = plans.packages.filter((p) => p.planCode === level.code);
        if (packages.length === 0) return null;
        return (
          <div key={level.code} className="flex flex-col gap-3">
            <h3 className="px-4 text-lg font-semibold sm:px-0">{level.name}</h3>
            <div className="grid gap-4 md:grid-cols-3">
              {packages.map((p) => (
                <PackageCard key={p.code} pkg={p} current={p.code === current} highlight={p.priorityRanking && p.code !== current} action={action?.(p)} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PackageCard({ pkg, highlight, current, action }: { pkg: PublicPackage; highlight?: boolean; current?: boolean; action?: React.ReactNode }) {
  const features = [
    pkg.maxOffers ? `${pkg.maxOffers} live offer posts` : 'Shop listing only',
    pkg.maxCoupons ? `${pkg.maxCoupons} coupons at a time` : null,
    pkg.maxBanners ? `${pkg.maxBanners} offer banners in the area` : null,
    pkg.maxShopVideos ? `${pkg.maxShopVideos} shop ${pkg.maxShopVideos === 1 ? 'video' : 'videos'}` : null,
    pkg.notifyFollowers ? 'Followers notified of new offers' : null,
    pkg.allInsights ? 'All insights charts' : 'Visitors and followers charts',
    pkg.maxStaff ? `Owner + ${pkg.maxStaff} staff ${pkg.maxStaff === 1 ? 'login' : 'logins'}` : 'Owner login',
    pkg.priorityRanking ? 'Priority in the feed' : null,
    pkg.includesAppointments ? 'Appointments: customers book a token' : null,
    pkg.includesDelivery ? 'Home-delivery orders and store items' : null,
    pkg.includesDelivery && pkg.whatsappCreditsMonthly ? `${pkg.whatsappCreditsMonthly} WhatsApp order alerts a month` : null,
  ].filter((f): f is string => Boolean(f));
  const free = pkg.planCode === 'free';
  return (
    <Card className={cn('flex flex-col gap-4 p-5', highlight && 'ring-2 ring-primary')}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-lg font-semibold">{pkg.name}</h4>
        {current ? <Badge tone="success">Current</Badge> : highlight && <Badge tone="primary">Most reach</Badge>}
      </div>
      <p>
        {free || pkg.priceMonthly > 0 ? (
          <>
            <span className="text-3xl font-semibold">{pkg.priceMonthly ? rupees(pkg.priceMonthly) : '₹0'}</span>
            <span className="text-muted"> / month{pkg.priceMonthly ? ' + GST' : ''}</span>
          </>
        ) : (
          <span className="text-lg font-semibold text-muted">Price coming soon</span>
        )}
      </p>
      <ul className="flex flex-col gap-2 text-[15px]">
        {features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {f}
          </li>
        ))}
      </ul>
      {action && <div className="mt-auto pt-2">{action}</div>}
    </Card>
  );
}
