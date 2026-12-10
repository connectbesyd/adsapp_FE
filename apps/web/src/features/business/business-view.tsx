import { type PlanList, type PublicPlan } from '@adsapp/shared';
import { Badge, Card, cn } from '@adsapp/ui';
import { BadgeCheck, Bell, ChartLine, Check, QrCode, Store, Timer } from 'lucide-react';
import Link from 'next/link';
import { rupees } from '@/lib/format';

/** "List your business" landing (S-01): why, how, plans, then sign-up. */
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
          <h2 className="px-4 text-xl font-semibold sm:px-0">Plans</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.plans.map((p) => (
              <PlanCard key={p.code} plan={p} highlight={p.code === 'premium'} />
            ))}
          </div>
          <p className="px-4 text-sm text-muted sm:px-0">
            Prices are per month plus {plans.gstPercent}% GST. Home delivery orders need the Delivery add-on ({rupees(plans.deliveryAddon.priceMonthly)}/month + GST), available on every plan.
          </p>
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

export function PlanCard({ plan, highlight, current, action }: { plan: PublicPlan; highlight?: boolean; current?: boolean; action?: React.ReactNode }) {
  const features = [
    plan.maxOffers ? `${plan.maxOffers} live offer posts` : 'Shop listing only',
    plan.maxCoupons ? `${plan.maxCoupons} coupons at a time` : null,
    plan.maxBanners ? `${plan.maxBanners} offer banners in the area` : null,
    plan.notifyFollowers ? 'Followers notified of new offers' : null,
    plan.allInsights ? 'All insights charts' : 'Visitors and followers charts',
    plan.maxStaff ? `Owner + ${plan.maxStaff} staff login` : 'Owner login',
    plan.priorityRanking ? 'Priority in the feed' : null,
    'Delivery add-on available',
  ].filter(Boolean);
  return (
    <Card className={cn('flex flex-col gap-4 p-5', highlight && 'ring-2 ring-primary')}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{plan.name}</h3>
        {current ? <Badge tone="success">Current plan</Badge> : highlight && <Badge tone="primary">Most reach</Badge>}
      </div>
      <p>
        <span className="text-3xl font-semibold">{plan.priceMonthly ? rupees(plan.priceMonthly) : '₹0'}</span>
        <span className="text-muted"> / month{plan.priceMonthly ? ' + GST' : ''}</span>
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
