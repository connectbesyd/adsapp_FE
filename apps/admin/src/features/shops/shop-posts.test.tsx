import { type AdminShopPost } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { postRequest } from '@/lib/shop-posts';
import { ShopPostsView } from './shop-posts';

vi.mock('@/lib/api', () => ({ adminApi: {} }));
vi.mock('@/lib/queries', () => ({ useAct: vi.fn(), useShopPosts: vi.fn() }));
beforeEach(() => {
  // jsdom has no <dialog> methods.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});
afterEach(cleanup);

const post: AdminShopPost = {
  id: 'o1',
  type: 'offer',
  kind: 'offer',
  title: 'Diwali sale',
  text: null,
  photos: [],
  thumbnailUrl: null,
  youtubeId: null,
  discountLabel: '20% off',
  price: null,
  offerPrice: null,
  state: 'live',
  stateReason: null,
  from: '2026-12-20T00:00:00.000Z',
  to: '2027-01-10T00:00:00.000Z',
  likeCount: 3,
  poster: null,
  createdAt: '2026-12-20T00:00:00.000Z',
  openReports: 2,
  reporters: 2,
  reasons: [{ reason: 'offer_not_honoured', count: 2 }],
  reports: [
    { id: 'r1', targetType: 'coupon', targetId: 'c1', targetTitle: 'Diwali sale', reason: 'offer_not_honoured', note: 'They refused my coupon', photo: null, status: 'open', resolutionNote: null, reporter: { id: 'u1', name: 'Asha', canReport: true }, createdAt: '2026-12-21T00:00:00.000Z', handledAt: null },
  ],
  requested: false,
  actions: ['dismiss', 'suspend', 'remove'],
};
const view = (over: Partial<Parameters<typeof ShopPostsView>[0]> = {}) => {
  const onAct = vi.fn().mockResolvedValue(undefined);
  render(<ShopPostsView slug="city" role="manager" type="offer" onType={vi.fn()} counts={[{ type: 'offer', posts: 1, reportedPosts: 1, openReports: 2 }, { type: 'item', posts: 4, reportedPosts: 2, openReports: 2 }]} posts={[post]} state="ready" onRetry={vi.fn()} onAct={onAct} {...over} />);
  return onAct;
};

describe('a shop’s posts in the panel', () => {
  it('shows what was reported, and suspends with a reason', async () => {
    const onAct = view();
    screen.getByRole('tab', { name: /Offers & coupons 2 reports/ });
    expect(screen.queryByText(/They refused my coupon/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Read 2 reports' }));
    screen.getByText(/They refused my coupon/);
    screen.getByText(/its coupon/);

    fireEvent.click(screen.getByRole('button', { name: 'Suspend: Diwali sale' }));
    screen.getByText(/until somebody on the team restores it/);
    const confirm = screen.getByRole('button', { name: 'Suspend' });
    fireEvent.click(confirm);
    await screen.findByText('Write a reason (at least 3 characters).');
    expect(onAct).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'Coupon refused twice' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(onAct).toHaveBeenCalledWith(post, 'suspend', 'Coupon refused twice'));
  });

  it('has a Reports tab with the reported posts of every kind', () => {
    const onType = vi.fn();
    view({ onType });
    fireEvent.click(screen.getByRole('tab', { name: /^Reports ?3$/ }));
    expect(onType).toHaveBeenCalledWith('reported');
    cleanup();

    view({ type: 'reported', posts: [post, { ...post, id: 'i1', type: 'item', kind: null, title: 'Cake' }] });
    screen.getByText('Offer');
    screen.getByText('Item');
    screen.getByRole('button', { name: 'Suspend: Cake' });
  });

  it('with no reported post, says where reports about the shop are', () => {
    view({ type: 'reported', posts: [] });
    screen.getByText('No reported posts');
    expect(screen.getByRole('link', { name: 'Reports page' }).getAttribute('href')).toBe('/moderation');
  });

  it('support asks, and sees when a request is waiting', () => {
    view({ role: 'support', posts: [{ ...post, actions: ['remove'] }, { ...post, id: 'o2', title: 'Old sale', actions: [], requested: true }] });
    fireEvent.click(screen.getByRole('button', { name: 'Request removal: Diwali sale' }));
    screen.getByText(/the super admin gets your request/);
    screen.getByRole('button', { name: 'Send request' });
    screen.getByText('Waiting for the super admin');
    expect(screen.queryByRole('button', { name: /Old sale/ })).toBeNull();
  });

  it('a suspended post says why and can be restored', () => {
    view({ posts: [{ ...post, state: 'suspended', stateReason: 'Fake discount', openReports: 0, reasons: [], reports: [], actions: ['restore', 'remove'] }] });
    screen.getByText('Suspended');
    screen.getByText('Reason: Fake discount');
    screen.getByRole('button', { name: 'Restore: Diwali sale' });
    expect(screen.queryByRole('link', { name: /See it in the app/ })).toBeNull();
  });

  it('sends every kind to its own moderation route', () => {
    const to = (type: AdminShopPost['type']) => postRequest('s1', { id: 'p1', type }, 'suspend', 'Why');
    expect(to('offer')).toEqual({ path: '/admin/moderation/shops/s1/resolve', body: { action: 'suspend_content', note: 'Why', content: { type: 'offer', id: 'p1' } } });
    expect(to('item').body).toMatchObject({ content: { type: 'item', id: 'p1' } });
    expect(to('banner')).toEqual({ path: '/admin/banners/p1/action', body: { action: 'pause', reason: 'Why' } });
    expect(to('event')).toEqual({ path: '/admin/moderation/events/p1/resolve', body: { action: 'pause', note: 'Why' } });
    expect(to('video')).toEqual({ path: '/admin/moderation/videos/p1/action', body: { action: 'hide', reason: 'Why' } });
  });
});
