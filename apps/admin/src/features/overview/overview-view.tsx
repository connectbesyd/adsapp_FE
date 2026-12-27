import { type AdminOverview, type AdminTrends } from '@adsapp/shared';
import { type ReactNode } from 'react';
import { Alert, BadgeCheck, CalendarClock, CreditCard, Flag, IdCard, LifeBuoy, NoEntry, PauseCircle, ShoppingBag, Sparkles, Store, Ticket, TicketPercent, Users, Wallet } from '@/components/icons';
import { PageHeader } from '@/components/page-header';
import { Hero, StatTile } from '@/components/tiles';
import { date, plural, rupees } from '@/lib/format';
import { TotalTile } from './total-tile';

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

const count = (n: number) => n.toLocaleString('en-IN');

/** Overview (A-03): the totals so far in the blue card, each with its graph, then stat tiles; each opens the screen that acts on it. */
export function OverviewView({ data, month }: { data: AdminOverview; /** The last 30 days, for the graphs; null: they didn't load. */ month: AdminTrends | null | undefined }) {
  const { shops, subscriptions: subs, totals } = data;
  const daily = month && month.metrics;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Overview" />
      <Hero eyebrow={`Today · ${date(new Date().toISOString())}`} title={waitingLine(data)}>
        {/* "–": the API is older than the panel and doesn't send the totals yet. */}
        <TotalTile label="Total shops" total={totals?.shops} added={daily && daily.newShops} format={count} sub={`${count(shops.live)} live`} icon={Store} href="/shops" />
        <TotalTile
          label="Total users"
          total={totals && totals.customers + totals.owners}
          added={daily && (daily.newUsers ?? null)}
          format={count}
          sub={totals && `${plural(totals.customers, 'customer')}, ${plural(totals.owners, 'shop owner')}`}
          icon={Users}
          href="/users"
        />
        <TotalTile label="Shop sub-users" total={totals?.staff} added={daily && (daily.newStaff ?? null)} format={count} sub="Staff logins made by shops" icon={IdCard} href="/users?role=staff" />
        <TotalTile label="Total revenue" total={totals?.revenue} added={daily && daily.revenue} format={rupees} sub={`${rupees(data.revenueThisMonth)} this month, incl. GST`} icon={Wallet} href="/revenue" />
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
      <Section title="Today">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 [&>*:first-child]:max-md:col-span-2">
          <StatTile label="Orders" value={count(data.ordersToday)} icon={ShoppingBag} sub={`${count(data.ordersWaiting)} waiting for a shop`} />
          <StatTile label="Coupons claimed" value={count(data.couponsClaimedToday)} icon={TicketPercent} />
          <StatTile label="Coupons redeemed" value={count(data.couponsRedeemedToday)} icon={Ticket} />
        </div>
      </Section>
      <Section title="Shops and subscriptions">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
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
