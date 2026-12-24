import { type SavedOffer, type SavedShop } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type SavedList, SavedView } from './saved-view';

// The page header's back button uses the app router.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/profile/saved',
}));

const offer = (id: string, available: boolean): SavedOffer => ({
  offer: {
    id,
    kind: 'offer',
    couponDesign: 'classic',
    title: `Offer ${id}`,
    poster: null,
    discountLabel: '10% off',
    validTo: '2099-01-01T00:00:00.000Z',
  },
  shop: { id: 's1', slug: 'ravi', name: 'Ravi Fancy Store', logo: null },
  available,
  savedAt: '2026-12-12T00:00:00.000Z',
});

const shop = (id: string, isLive: boolean): SavedShop => ({
  id,
  slug: `shop-${id}`,
  name: `Shop ${id}`,
  logo: null,
  category: null,
  addressLine: null,
  isLive,
  savedAt: '2026-12-12T00:00:00.000Z',
});

function list<T>(items: T[], more: Partial<SavedList<T>> = {}): SavedList<T> {
  return {
    items,
    pending: false,
    error: false,
    hasMore: false,
    loadingMore: false,
    onMore: vi.fn(),
    onRetry: vi.fn(),
    ...more,
  };
}

function view(p: Partial<Parameters<typeof SavedView>[0]> = {}) {
  const props = {
    tab: 'offers' as const,
    onTab: vi.fn(),
    offers: list<SavedOffer>([]),
    shops: list<SavedShop>([]),
    busyId: null,
    onRemoveOffer: vi.fn(),
    onRemoveShop: vi.fn(),
    ...p,
  };
  render(<SavedView {...props} />);
  return props;
}

describe('SavedView (U-39)', () => {
  afterEach(cleanup);

  it('links a live offer, greys an ended one, and removes on tap', () => {
    const p = view({ offers: list([offer('o1', true), offer('o2', false)]) });
    expect(screen.getByRole('link', { name: 'Offer o1' }).getAttribute('href')).toBe('/s/ravi/offers/o1');
    expect(screen.queryByRole('link', { name: 'Offer o2' })).toBeNull();
    expect(screen.getByText('Ended')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Offer o2 from saved' }));
    expect(p.onRemoveOffer).toHaveBeenCalledWith(expect.objectContaining({ available: false }));
  });

  it('shows an empty state, and Show more only while there are more pages', () => {
    view();
    expect(screen.getByText('No saved offers yet')).toBeTruthy();
    cleanup();
    const p = view({ offers: list([offer('o1', true)], { hasMore: true }) });
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(p.offers.onMore).toHaveBeenCalled();
  });

  it('lists saved shops; a paused shop is not linked', () => {
    view({ tab: 'shops', shops: list([shop('a', true), shop('b', false)]) });
    expect(screen.getByRole('link', { name: 'Shop a' }).getAttribute('href')).toBe('/s/shop-a');
    expect(screen.queryByRole('link', { name: 'Shop b' })).toBeNull();
    expect(screen.getByText('Not available now')).toBeTruthy();
  });

  it('offers a retry when the list fails to load', () => {
    const p = view({ offers: list<SavedOffer>([], { error: true }) });
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(p.offers.onRetry).toHaveBeenCalled();
  });
});
