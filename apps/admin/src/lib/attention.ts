import { type AdminOverview } from '@adsapp/shared';
import { Alert, type AppIcon, BadgeCheck, CalendarClock, Flag, LifeBuoy } from '@/components/icons';

export interface AttentionItem {
  label: string;
  count: number;
  sub?: string;
  icon: AppIcon;
  /** The page where it is handled. */
  href: string;
  tone?: 'danger' | 'warning';
}

/** What waits for someone in the team: the overview's "Needs attention" row and the bell show this same list. */
export function attentionItems(data: AdminOverview): AttentionItem[] {
  return [
    { label: 'Open reports', count: data.openReports, icon: Flag, href: '/moderation', tone: 'danger' },
    { label: 'Approvals waiting', count: data.pendingApprovals, icon: BadgeCheck, href: '/approvals', tone: 'warning' },
    { label: 'Open tickets', count: data.openTickets, sub: `${data.unassignedTickets.toLocaleString('en-IN')} unassigned`, icon: LifeBuoy, href: '/tickets' },
    { label: 'Payments failed', count: data.subscriptions.paymentFailed, icon: Alert, href: '/subscriptions?view=payment_failed', tone: 'danger' },
    { label: 'Shops going live', count: data.shops.goingLive, icon: CalendarClock, href: '/shops/new' },
  ];
}
