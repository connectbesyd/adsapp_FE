import { type AdminOverview } from '@adsapp/shared';
import { Card, cn } from '@adsapp/ui';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { PageHeader } from '@/components/page-header';
import { rupees } from '@/lib/format';

function Tile({ label, value, href, tone, sub }: { label: string; value: ReactNode; href?: string; tone?: 'danger' | 'warning'; sub?: ReactNode }) {
  const body = (
    <Card className={cn('flex h-full flex-col gap-1 p-4', href && 'hover:ring-1 hover:ring-line')}>
      <span className="text-sm text-muted">{label}</span>
      <span className={cn('text-[28px] leading-tight font-semibold tabular-nums', tone === 'danger' && 'text-danger', tone === 'warning' && 'text-warning')}>{value}</span>
      {sub && <span className="text-sm text-muted">{sub}</span>}
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{children}</div>
    </section>
  );
}

/** Overview (A-03): stat tiles; each opens the screen that acts on it. */
export function OverviewView({ data }: { data: AdminOverview }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Overview" />
      <Section title="Needs attention">
        <Tile label="Open reports" value={data.openReports} href="/moderation" tone={data.openReports ? 'danger' : undefined} />
        <Tile label="Approvals waiting" value={data.pendingApprovals} href="/approvals" tone={data.pendingApprovals ? 'warning' : undefined} />
        <Tile label="Open tickets" value={data.openTickets} href="/tickets" sub={`${data.unassignedTickets} unassigned`} />
        <Tile label="Payments failed" value={data.subscriptions.paymentFailed} href="/subscriptions?view=payment_failed" tone={data.subscriptions.paymentFailed ? 'danger' : undefined} />
        <Tile label="Shops going live" value={data.shops.goingLive} href="/shops/new" />
      </Section>
      <Section title="Shops">
        <Tile label="New in 7 days" value={data.shops.newLast7Days} href="/shops/new" />
        <Tile label="Live" value={data.shops.live} href="/shops?status=live" />
        <Tile label="Paused" value={data.shops.paused} href="/shops?status=paused" />
        <Tile label="Suspended" value={data.shops.suspended} href="/shops?status=suspended" />
      </Section>
      <Section title="Money">
        <Tile label="Revenue this month" value={rupees(data.revenueThisMonth)} href="/revenue" sub="Incl. GST, after refunds" />
        <Tile label="Active subscriptions" value={data.subscriptions.active} href="/subscriptions" />
        <Tile label="Expiring in 7 days" value={data.subscriptions.expiringIn7Days} href="/subscriptions?view=expiring" />
      </Section>
      <Section title="Today">
        <Tile label="Orders" value={data.ordersToday} sub={`${data.ordersWaiting} waiting for a shop`} />
        <Tile label="Coupons claimed" value={data.couponsClaimedToday} />
        <Tile label="Coupons redeemed" value={data.couponsRedeemedToday} />
      </Section>
    </div>
  );
}
