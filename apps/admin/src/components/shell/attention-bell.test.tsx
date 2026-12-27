import { type AdminOverview } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OverviewView } from '@/features/overview/overview-view';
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

describe('admin notification bell', () => {
  it('counts what waits, and lists only that, each opening its page', () => {
    render(<AttentionBell data={busy} failed={false} />);
    expect(bell().getAttribute('aria-label')).toBe('Notifications, 41 waiting');
    expect(bell().textContent).toBe('41');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(bell());
    const rows = within(screen.getByRole('dialog', { name: 'Notifications' })).getAllByRole('link');
    expect(rows.map((r) => [r.textContent, r.getAttribute('href')])).toEqual([
      ['Open reports16', '/moderation'],
      ['Open tickets21 unassigned23', '/tickets'],
      ['Payments failed2', '/subscriptions?view=payment_failed'],
    ]);
  });

  it('has no number when nothing waits, and closes on Esc and on a click outside', () => {
    render(<AttentionBell data={quiet} failed={false} />);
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

  it('never says "All done" when the numbers did not load', () => {
    render(<AttentionBell data={undefined} failed />);
    fireEvent.click(bell());
    screen.getByText(/Couldn’t load your notifications/);
    expect(screen.queryByText('All done')).toBeNull();
  });

  it('the overview keeps the same list as tiles, without the headline in the blue card', () => {
    render(<OverviewView data={quiet} month={null} />);
    expect(screen.queryByText(/waiting for you/)).toBeNull();
    for (const label of ['Open reports', 'Approvals waiting', 'Open tickets', 'Payments failed', 'Shops going live']) screen.getByRole('link', { name: label });
  });
});
