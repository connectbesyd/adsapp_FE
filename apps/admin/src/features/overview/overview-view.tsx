import { type AdminOverview } from '@adsapp/shared';
import { type ReactNode } from 'react';
import { Alert, BadgeCheck, CalendarClock, CreditCard, Flag, LifeBuoy, NoEntry, PauseCircle, ShoppingBag, Sparkles, Store, Ticket, TicketPercent, Wallet } from '@/components/icons';
import { PageHeader } from '@/components/page-header';
import { Hero, HeroTile, StatTile } from '@/components/tiles';
import { date, plural, rupees } from '@/lib/format';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[17px] font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/** "16 reports, 21 tickets and 1 approval are waiting": the first thing to read in the morning. */
function waitingLine(data: AdminOverview): string {
  const parts = [
    data.openReports > 0 && plural(data.openReports, 'report'),
    data.openTickets > 0 && plural(data.openTickets, 'ticket'),
    data.pendingApprovals > 0 && plural(data.pendingApprovals, 'approval'),
  ].filter((p): p is string => !!p);
  if (parts.length === 0) return 'Nothing is waiting for you';
  const total = data.openReports + data.openTickets + data.pendingApprovals;
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
  return `${list} ${total === 1 ? 'is' : 'are'} waiting`;
}

/** Overview (A-03): today in the blue card, then stat tiles; each opens the screen that acts on it. */
export function OverviewView({ data }: { data: AdminOverview }) {
  const { shops, subscriptions: subs } = data;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Overview" />
      <Hero eyebrow={`Today · ${date(new Date().toISOString())}`} title={waitingLine(data)}>
        <HeroTile label="Orders" value={data.ordersToday.toLocaleString('en-IN')} sub={`${data.ordersWaiting.toLocaleString('en-IN')} waiting for a shop`} icon={ShoppingBag} />
        <HeroTile label="Coupons claimed" value={data.couponsClaimedToday.toLocaleString('en-IN')} icon={TicketPercent} />
        <HeroTile label="Coupons redeemed" value={data.couponsRedeemedToday.toLocaleString('en-IN')} icon={Ticket} />
        <HeroTile label="Revenue this month" value={rupees(data.revenueThisMonth)} sub="Incl. GST, after refunds" icon={Wallet} href="/revenue" />
      </Hero>
      <Section title="Needs attention">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5 [&>*:first-child]:max-md:col-span-2">
          <StatTile label="Open reports" value={data.openReports} icon={Flag} href="/moderation" tone={data.openReports ? 'danger' : undefined} />
          <StatTile label="Approvals waiting" value={data.pendingApprovals} icon={BadgeCheck} href="/approvals" tone={data.pendingApprovals ? 'warning' : undefined} />
          <StatTile label="Open tickets" value={data.openTickets} icon={LifeBuoy} href="/tickets" sub={`${data.unassignedTickets} unassigned`} />
          <StatTile label="Payments failed" value={subs.paymentFailed} icon={Alert} href="/subscriptions?view=payment_failed" tone={subs.paymentFailed ? 'danger' : undefined} />
          <StatTile label="Shops going live" value={shops.goingLive} icon={CalendarClock} href="/shops/new" />
        </div>
      </Section>
      <Section title="Shops and subscriptions">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <StatTile label="New in 7 days" value={shops.newLast7Days} icon={Sparkles} href="/shops/new" />
          <StatTile label="Live" value={shops.live} icon={Store} href="/shops?status=live" />
          <StatTile label="Paused" value={shops.paused} icon={PauseCircle} href="/shops?status=paused" />
          <StatTile label="Suspended" value={shops.suspended} icon={NoEntry} href="/shops?status=suspended" />
          <StatTile label="Active subscriptions" value={subs.active} icon={CreditCard} href="/subscriptions" />
          <StatTile label="Expiring in 7 days" value={subs.expiringIn7Days} icon={CalendarClock} href="/subscriptions?view=expiring" />
        </div>
      </Section>
    </div>
  );
}
