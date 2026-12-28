import { type AdminRole, type AdminShopPost, type ModerationGroup } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ModerationView } from './moderation-view';

vi.mock('next/navigation', () => ({ usePathname: () => '/moderation' }));
const { posts, run } = vi.hoisted(() => ({ posts: { current: [] as unknown[] }, run: vi.fn() }));
vi.mock('@/lib/api', () => ({ adminApi: { post: run } }));
vi.mock('@/lib/queries', () => ({
  useAct: () => (fn: () => Promise<unknown>) => fn(),
  useShopPosts: () => ({ data: { pages: [{ posts: posts.current }] }, hasNextPage: false, isFetching: false, isError: false, isPending: false }),
}));
// jsdom has no <dialog> methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

const report = (over: Partial<ModerationGroup['reports'][number]>): ModerationGroup['reports'][number] => ({
  id: 'r1',
  targetType: 'shop',
  targetId: 's1',
  targetTitle: null,
  reason: 'fake_shop',
  note: null,
  photo: null,
  status: 'open',
  resolutionNote: null,
  reporter: { id: 'u1', name: 'Asha', canReport: true },
  createdAt: '2026-12-22T00:00:00.000Z',
  handledAt: null,
  ...over,
});
const aboutShop = report({});
const aboutOffer = report({ id: 'r2', targetType: 'offer', targetId: 'o1', targetTitle: 'Diwali sale' });

function view(role: AdminRole, reports: ModerationGroup['reports']) {
  const onResolve = vi.fn().mockResolvedValue(undefined);
  const group: ModerationGroup = {
    shop: { id: 's1', name: 'Cafe B', slug: 'cafe-b', status: 'live', statusReason: null },
    openReports: reports.length,
    reporters: 1,
    reasons: [{ reason: 'fake_shop', count: reports.length }],
    lastReportAt: '2026-12-22T00:00:00.000Z',
    reports,
  };
  render(
    <ModerationView view="open" onViewChange={vi.fn()} groups={[group]} state="ready" onRetry={vi.fn()} role={role} onResolve={onResolve} />,
  );
  return onResolve;
}

describe('removing reported content', () => {
  it('is not offered to support when only the shop itself was reported', () => {
    view('support', [aboutShop]);
    expect(screen.queryByRole('button', { name: /^Request/ })).toBeNull();
    screen.getByText(/A manager decides on these reports/);
  });

  it('is not offered to a manager either, who keeps the other actions', () => {
    view('manager', [aboutShop]);
    expect(screen.queryByRole('button', { name: 'Remove content' })).toBeNull();
    expect(screen.queryByText(/A manager decides/)).toBeNull();
    screen.getByRole('button', { name: 'Suspend shop' });
  });

  it('asks for the missing pick under its own box, then sends it', async () => {
    const onResolve = view('support', [aboutShop, aboutOffer]);
    fireEvent.click(screen.getByRole('button', { name: 'Request removal' }));
    const reason = screen.getByLabelText<HTMLTextAreaElement>(/Reason/);
    const pick = screen.getByLabelText<HTMLSelectElement>(/What to remove/);
    fireEvent.input(reason, { target: { value: 'Fake offer' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    screen.getByText('Pick the offer, coupon or item to remove.');
    expect(pick.getAttribute('aria-invalid')).toBe('true');
    expect(reason.getAttribute('aria-invalid')).toBeNull();
    expect(onResolve).not.toHaveBeenCalled();

    fireEvent.change(pick, { target: { value: 'o1' } });
    expect(screen.queryByText('Pick the offer, coupon or item to remove.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    await waitFor(() =>
      expect(onResolve).toHaveBeenCalledWith('s1', {
        action: 'remove_content',
        note: 'Fake offer',
        content: { type: 'offer', id: 'o1' },
      }),
    );
  });
});

const read = () => fireEvent.click(screen.getByRole('button', { name: /^Read \d+ reports?$/ }));

describe('the reports on a card', () => {
  const post: AdminShopPost = {
    id: 'o1', type: 'offer', kind: 'offer', title: 'Diwali sale', text: 'Only today', photos: [], thumbnailUrl: null, youtubeId: null, discountLabel: '20% off', price: null, offerPrice: null,
    state: 'live', stateReason: null, from: null, to: null, likeCount: 0, poster: null, createdAt: '2026-12-20T00:00:00.000Z', openReports: 1, reporters: 1,
    reasons: [{ reason: 'fake_shop', count: 1 }], reports: [aboutOffer], requested: false, actions: ['suspend', 'remove'],
  };

  it('are hidden until the arrow opens them, and hide again', () => {
    view('manager', [aboutShop, aboutOffer]);
    expect(screen.queryByRole('link', { name: 'Fake shop' })).toBeNull();
    const arrow = screen.getByRole('button', { name: 'Read 2 reports' });
    expect(arrow.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(arrow);
    screen.getByRole('link', { name: 'Fake shop' });
    screen.getByRole('button', { name: /offer: Diwali sale/ });
    fireEvent.click(screen.getByRole('button', { name: 'Hide 2 reports' }));
    expect(screen.queryByRole('link', { name: 'Fake shop' })).toBeNull();
  });

  it('open the post they are about, where it can be suspended', async () => {
    posts.current = [post];
    run.mockReset().mockResolvedValue({ status: 'done' });
    view('manager', [aboutShop, aboutOffer]);
    read();
    // A report about the shop itself goes to the shop's page.
    expect(screen.getByRole('link', { name: 'Fake shop' }).getAttribute('href')).toBe('/shops/s1');
    fireEvent.click(screen.getByRole('button', { name: /offer: Diwali sale/ }));
    screen.getByText('Only today');

    fireEvent.click(screen.getByRole('button', { name: 'Suspend: Diwali sale' }));
    fireEvent.input(screen.getByLabelText(/Reason/), { target: { value: 'Not honoured' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    await waitFor(() => expect(screen.queryByText('Only today')).toBeNull());
    expect(run).toHaveBeenCalledWith('/admin/moderation/shops/s1/resolve', { action: 'suspend_content', note: 'Not honoured', content: { type: 'offer', id: 'o1' } });
  });

  it('a coupon’s report opens its offer; support asks for the suspension', () => {
    posts.current = [{ ...post, reports: [report({ id: 'r3', targetType: 'coupon', targetId: 'c1' })] }];
    view('support', [report({ id: 'r3', targetType: 'coupon', targetId: 'c1', targetTitle: 'Coupon: Diwali sale' })]);
    read();
    fireEvent.click(screen.getByRole('button', { name: /Coupon: Diwali sale/ }));
    screen.getByText('Only today');
    fireEvent.click(screen.getByRole('button', { name: 'Request suspension: Diwali sale' }));
    screen.getByText(/the super admin gets your request/);
  });

  it('says so when the post has no open reports any more', () => {
    posts.current = [];
    view('manager', [aboutOffer]);
    read();
    fireEvent.click(screen.getByRole('button', { name: /offer: Diwali sale/ }));
    screen.getByText('No open reports on this post now');
  });
});
