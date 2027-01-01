import { type OfferStatsList, type OwnerOffer } from '@adsapp/shared';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { OffersView } from './offers-view';

// jsdom's <dialog> has no showModal / close of its own.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/shop/offers',
}));

afterEach(cleanup);

const photo = {
  key: 'k',
  url: 'https://cdn.test/p.webp',
  sizes: {
    sm: 'https://cdn.test/sm.webp',
    md: 'https://cdn.test/md.webp',
    lg: 'https://cdn.test/lg.webp',
  },
} as OwnerOffer['poster'];

const offer = (over: Partial<OwnerOffer>): OwnerOffer => ({
  id: 'o1',
  kind: 'offer',
  couponDesign: 'classic',
  title: 'New phone launch',
  poster: photo,
  images: photo ? [photo] : [],
  photoShape: 'wide',
  likeCount: 0,
  discountType: 'free_item',
  discountValue: null,
  buyQty: null,
  getQty: null,
  minBill: null,
  discountLabel: 'Free item',
  terms: null,
  validFrom: '2026-12-27T00:00:00.000Z',
  validTo: '2027-01-03T00:00:00.000Z',
  state: 'live',
  statusReason: null,
  items: [],
  coupon: null,
  locked: false,
  deletesAt: null,
  publishedAt: '2026-12-27T00:00:00.000Z',
  createdAt: '2026-12-27T00:00:00.000Z',
  updatedAt: '2026-12-27T00:00:00.000Z',
  ...over,
});

const stats = {
  range: 30,
  from: '2026-11-29',
  to: '2026-12-28',
  offers: [{ offerId: 'o1', views: 1, couponClicks: 0, orders: 0 }],
} as unknown as OfferStatsList;

function view(over: Partial<Parameters<typeof OffersView>[0]> = {}) {
  const props: Parameters<typeof OffersView>[0] = {
    offers: [offer({})],
    more: { hasMore: false, loading: false, onLoad: vi.fn() },
    stats,
    showStats: true,
    usage: null,
    onAction: vi.fn(async () => {}),
    onUpgrade: vi.fn(),
    ...over,
  };
  const { container } = render(<OffersView {...props} />);
  return { props, container };
}

const openMenu = () =>
  fireEvent.click(screen.getByRole('button', { name: 'More options for New phone launch' }));

describe('Offers list (28 Dec 2026 design)', () => {
  it("shows a photo in the post's own shape, so its sides aren't cut off", () => {
    const { container } = view();
    expect(container.querySelector('li img')?.className).toContain('aspect-video');
    cleanup();
    const tall = view({ offers: [offer({ photoShape: 'tall' })] });
    expect(tall.container.querySelector('li img')?.className).toContain('aspect-[4/5]');
  });

  it('writes one view as "1 view"', () => {
    view();
    expect(screen.getByText(/1 view · 0 coupon taps · 0 orders/)).toBeTruthy();
  });

  it('shows staff no numbers', () => {
    view({ stats: null, showStats: false });
    expect(screen.queryByText('Coupon taps')).toBeNull();
    expect(screen.queryByText(/last 30 days/)).toBeNull();
    expect(screen.queryByText(/1 view/)).toBeNull();
  });

  it('pauses from the ⋯ menu', async () => {
    const { props } = view();
    openMenu();
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Pause offer' }));
    });
    expect(props.onAction).toHaveBeenCalledWith(props.offers[0], 'pause');
  });

  it('asks before ending', () => {
    const { props } = view();
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'End offer' }));
    expect(screen.getByText('End this offer?')).toBeTruthy();
    expect(props.onAction).not.toHaveBeenCalled();
  });

  it('offers Publish and End, not Pause, on a paused post', () => {
    view({ offers: [offer({ state: 'paused' })] });
    fireEvent.click(screen.getByRole('tab', { name: /Paused/ }));
    const row = within(screen.getByRole('listitem'));
    expect(row.getByRole('button', { name: 'Publish' })).toBeTruthy();
    openMenu();
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent?.trim())).toEqual([
      'End offer',
    ]);
  });
});
