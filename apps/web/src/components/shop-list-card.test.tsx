import { type ShopCard } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShopListCard } from './shop-list-card';

// Wednesday 30 Dec 2026, 6 PM in India.
beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-30T18:00:00+05:30') }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const shop = (over: Partial<ShopCard> = {}) =>
  ({
    id: 's1',
    slug: 'shalin-rose',
    name: 'Shalin rose',
    logo: null,
    category: { slug: 'food', name: 'Restaurants & Cafés' },
    location: { lat: 10, lng: 76 },
    distanceM: 50,
    isOpenNow: true,
    hoursChangeAt: '2026-12-30T16:30:00.000Z',
    liveOffers: 4,
    liveCoupons: 1,
    followerCount: 2,
    delivers: true,
    takesAppointments: true,
    ...over,
  }) as ShopCard;
const text = (over: Partial<ShopCard>, action?: 'book' | 'order') => {
  const { container } = render(<ShopListCard shop={shop(over)} action={action} />);
  return container.textContent;
};

describe('a shop in the list', () => {
  it('on Order online: closing time, offers, followers and the order button', () => {
    const all = text({}, 'order');
    for (const part of [
      'Restaurants & Cafés · 50 m',
      'Open · Closes 10 PM',
      '4 offers · 1 coupon',
      '2 followers',
    ])
      expect(all).toContain(part);
    expect(all).not.toContain('Delivers');
    expect(screen.getByRole('link', { name: 'Order online' }).getAttribute('href')).toBe(
      '/s/shalin-rose?tab=items',
    );
    expect(screen.queryByRole('link', { name: 'Book a token' })).toBeNull();
  });

  it('on Book a token: the same card with its own button, and that it delivers', () => {
    expect(text({}, 'book')).toContain('2 followers · Delivers');
    expect(screen.getByRole('link', { name: 'Book a token' }).getAttribute('href')).toBe(
      '/s/shalin-rose/book',
    );
  });

  it('says when a closed shop opens, or that tokens can be booked ahead', () => {
    const closed = { isOpenNow: false, hoursChangeAt: '2026-12-31T03:30:00.000Z' };
    expect(text(closed, 'order')).toContain('Closed · Opens 9 AM');
    expect(text({ ...closed, hoursChangeAt: '2027-01-04T04:00:00.000Z' }, 'order')).toContain(
      'Opens 9:30 AM Mon',
    );
    expect(text(closed, 'book')).toContain('Closed · book ahead');
  });

  it('copes with 24-hour shops, no open days and lists without the time', () => {
    expect(text({ hoursChangeAt: null })).toContain('Open · 24 hours');
    expect(text({ hoursChangeAt: null, isOpenNow: false }, 'order')).toMatch(/Closed(?! ·)/);
    expect(text({ hoursChangeAt: undefined })).toMatch(/Open(?! ·)/);
  });

  it('has no button when the shop does neither', () => {
    text({ delivers: false, takesAppointments: false, liveOffers: 0, liveCoupons: 0 });
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});
