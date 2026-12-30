import { type PlanList } from '@adsapp/shared';
import { Badge, Card } from '@adsapp/ui';
import { ChartLine, Timer } from 'lucide-react';
import { BadgeCheck, Bell, QrCode, Store } from '@/components/solid-icons';
import Link from 'next/link';
import { PackagePicker } from './package-picker';
import { BackButton } from '@/components/back-button';
import { WebOnly } from '@/components/web-only';

/** "List your business" landing (S-01): why, how, packages, then sign-up. */
export function BusinessView({ plans }: { plans: PlanList | null }) {
  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <BackButton fallback="/" className="mt-4 sm:mt-0" />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-primary px-6 py-10 text-white sm:px-10">
          <Badge className="self-start bg-white/15 text-white">For shop owners</Badge>
          <h1 className="max-w-xl text-2xl leading-tight font-semibold sm:text-3xl">Put your shop in front of people nearby</h1>
          <p className="max-w-xl text-base text-white/90">
            Post offers and coupons, get followers who hear about every new deal, take home-delivery orders and see who is interested in your shop.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop/signup" className="inline-flex h-12 items-center rounded-control bg-white px-5 font-semibold text-primary hover:bg-white/90">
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
            <p className="text-sm text-muted">{s.body}</p>
          </div>
        ))}
      </Card>

      {plans && (
        <WebOnly>
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Packages</h2>
          <p className="text-sm text-muted">
            Pick one package. Prices are per month plus {plans.gstPercent}% GST. Appointments (token booking) and home-delivery orders come in the packages that include them.
          </p>
          <PackagePicker plans={plans} />
        </section>
        </WebOnly>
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
            <p className="text-sm text-muted">{s.body}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

export { PackageCard, PackageGroups, packageFeatures } from './package-cards';
