import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationsMenu } from './notifications-menu';

const api = vi.hoisted(() => {
  const client = () => ({ get: vi.fn(), post: vi.fn() });
  return { userApi: client(), staffApi: client() };
});
vi.mock('@/lib/api', () => api);
vi.mock('@/lib/session', () => ({
  useUserSession: () => ({ status: 'authenticated', user: { id: 'u1' } }),
  useStaffSession: () => ({ status: 'authenticated', user: { id: 'staff1' } }),
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/shop' }));

const order = {
  id: 'n1',
  type: 'new_order',
  title: 'New order',
  body: 'Order 12',
  link: null,
  read: false,
  createdAt: '2026-12-31T04:00:00.000Z',
};

function open(shop?: 'owner' | 'staff') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NotificationsMenu unread={1} shop={shop} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));
}
const seeAll = () =>
  screen.getByRole('link', { name: 'See all notifications' }).getAttribute('href');

beforeEach(() => {
  for (const c of [api.userApi, api.staffApi]) {
    c.get.mockReset().mockResolvedValue({ notifications: [order], unreadCount: 1, nextCursor: null });
    c.post.mockReset().mockResolvedValue({ unreadCount: 0 });
  }
});
afterEach(cleanup);

describe('the bell', () => {
  it('reads and marks with the staff login in the shop dashboard, not the customer one', async () => {
    open('staff');
    fireEvent.click(await screen.findByRole('button', { name: /New order/ }));
    await waitFor(() =>
      expect(api.staffApi.post).toHaveBeenCalledWith('/notifications/read', { ids: ['n1'] }),
    );
    expect(api.userApi.get).not.toHaveBeenCalled();
    expect(api.userApi.post).not.toHaveBeenCalled();
    expect(seeAll()).toBe('/shop/notifications');
  });

  it('uses the owner’s own login and stays in the dashboard', async () => {
    open('owner');
    await screen.findByRole('button', { name: /New order/ });
    expect(api.staffApi.get).not.toHaveBeenCalled();
    expect(seeAll()).toBe('/shop/notifications');
  });

  it('opens the customer page in the customer app', async () => {
    open();
    await screen.findByRole('button', { name: /New order/ });
    expect(api.staffApi.get).not.toHaveBeenCalled();
    expect(seeAll()).toBe('/notifications');
  });
});
