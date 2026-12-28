import { type AdminOverview, type AppNotification } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OverviewView } from '@/features/overview/overview-view';
import { type TeamAlerts } from '@/lib/team-alerts';
import { AttentionBell } from './attention-bell';

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({}) }));
afterEach(cleanup);

const quiet: AdminOverview = {
  shops: { newLast7Days: 0, goingLive: 0, live: 501, paused: 0, suspended: 0 },
  subscriptions: { active: 0, paymentFailed: 0, expiringIn7Days: 0 },
  revenueThisMonth: 0,
  ordersToday: 0,
  ordersWaiting: 0,
  couponsClaimedToday: 0,
  couponsRedeemedToday: 0,
  openTickets: 0,
  unassignedTickets: 0,
  openReports: 0,
  pendingApprovals: 0,
};
const busy: AdminOverview = { ...quiet, openReports: 16, openTickets: 23, unassignedTickets: 21, subscriptions: { ...quiet.subscriptions, paymentFailed: 2 } };
const bell = () => screen.getByRole('button', { name: /^Notifications/ });
const teamAlerts = (over: Partial<TeamAlerts> = {}): TeamAlerts => ({ state: 'ready', items: [], unread: 0, hasMore: false, loadingMore: false, onLoadMore: vi.fn(), onRetry: vi.fn(), onRead: vi.fn(), onReadAll: vi.fn(), ...over });
const ticket = '01a2bb7b-62f3-73b7-981d-fb8b7db72131';
const alert = (over: Partial<AppNotification>): AppNotification => ({ id: 'a1', type: 'ticket_reply', title: 'Ticket TKT-000024 is yours', body: 'My token', link: `/tickets/${ticket}`, shopId: null, offerId: null, orderId: null, read: false, createdAt: new Date().toISOString(), ...over });

describe('admin notification bell', () => {
  it('counts my unread alerts; a tap opens the ticket or request and marks it read', () => {
    const onRead = vi.fn();
    const items = [alert({}), alert({ id: 'a2', type: 'system', title: 'Approval needed', link: `/approvals/${ticket}`, read: true }), alert({ id: 'a3', type: 'order_update', title: 'Order #12 accepted', link: '/orders/12' })];
    render(<AttentionBell data={busy} failed={false} alerts={teamAlerts({ items, unread: 2, onRead })} />);
    expect(bell().getAttribute('aria-label')).toBe('Notifications, 2 unread');
    expect(bell().textContent).toBe('2');
    fireEvent.click(bell());
    expect(screen.getByRole('link', { name: /Approval needed/ }).getAttribute('href')).toBe(`/approvals/${ticket}`);
    // The panel has no order page, so this one opens nothing.
    fireEvent.click(screen.getByRole('button', { name: /Order #12 accepted/ }));
    expect(onRead).toHaveBeenLastCalledWith(items[2]);
    fireEvent.click(screen.getByRole('link', { name: /is yours/ }));
    expect(onRead).toHaveBeenLastCalledWith(items[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('marks all read, and shows older ones on request', () => {
    const alerts = teamAlerts({ items: [alert({})], unread: 1, hasMore: true });
    render(<AttentionBell data={quiet} failed={false} alerts={alerts} />);
    fireEvent.click(bell());
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show older' }));
    expect(alerts.onReadAll).toHaveBeenCalledTimes(1);
    expect(alerts.onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('lists under the alerts what waits for the team, each opening its page', () => {
    render(<AttentionBell data={busy} failed={false} alerts={teamAlerts()} />);
    fireEvent.click(bell());
    const rows = within(screen.getByRole('dialog', { name: 'Notifications' })).getAllByRole('link');
    expect(rows.map((r) => [r.textContent, r.getAttribute('href')])).toEqual([
      ['Open reports16', '/moderation'],
      ['Open tickets21 unassigned23', '/tickets'],
      ['Payments failed2', '/subscriptions?view=payment_failed'],
    ]);
  });

  it('has no number without unread alerts, and closes on Esc and on a click outside', () => {
    render(<AttentionBell data={quiet} failed={false} alerts={teamAlerts()} />);
    expect(bell().getAttribute('aria-label')).toBe('Notifications');
    expect(bell().textContent).toBe('');
    fireEvent.click(bell());
    screen.getByText('All done');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(bell());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('never says "All done" when the numbers did not load, and offers a retry for the alerts', () => {
    const alerts = teamAlerts({ state: 'error' });
    render(<AttentionBell data={undefined} failed alerts={alerts} />);
    fireEvent.click(bell());
    screen.getByText(/Couldn’t load the numbers/);
    expect(screen.queryByText('All done')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(alerts.onRetry).toHaveBeenCalledTimes(1);
  });

  it('the overview keeps the same list as tiles, without the headline in the blue card', () => {
    render(<OverviewView data={quiet} month={null} />);
    expect(screen.queryByText(/waiting for you/)).toBeNull();
    for (const label of ['Open reports', 'Approvals waiting', 'Open tickets', 'Payments failed', 'Shops going live']) screen.getByRole('link', { name: label });
  });
});
