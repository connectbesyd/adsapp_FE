import { type AdminSubscription } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SubscriptionsView } from './money-views';

// jsdom has no showModal().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(cleanup);

const sub = {
  id: 'sub1',
  shop: { id: 's1', name: 'City Bakery' },
  kind: 'plan',
  planCode: 'basic',
  manual: false,
  status: 'active',
  amount: 23600,
  currentPeriodEnd: '2027-01-15T00:00:00.000Z',
  cancelAtPeriodEnd: false,
} as unknown as AdminSubscription;

describe('the subscriptions table', () => {
  it('opens the shop from anywhere on the row, and the buttons keep their own job', () => {
    render(
      <SubscriptionsView view="all" onView={vi.fn()} search={{ text: '', onText: vi.fn(), q: '', searching: false, closest: false }} subs={[sub]} role="super_admin" state="ready" hasMore={false} onLoadMore={vi.fn()} onExtend={vi.fn()} onCancel={vi.fn()} />,
    );
    const link = screen.getByRole('link', { name: /City Bakery/ });
    expect(link.getAttribute('href')).toBe('/shops/s1');
    // Stretched over the whole row by the table.
    expect(link.className).toContain('after:inset-0');
    expect(link.closest('tr')?.className).toContain('relative');
    // The buttons lie above that link.
    const extend = screen.getByRole('button', { name: 'Extend' });
    expect(extend.parentElement?.className).toContain('z-10');
    fireEvent.click(extend);
    screen.getByText('Extend: City Bakery');
  });
});
