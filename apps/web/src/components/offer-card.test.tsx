import type { FeedItem } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OfferCard, type OfferPost } from './offer-card';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/queries/actions', () => ({
  useLike: () => ({ liked: false, likeCount: 0, toggle: vi.fn(), like: vi.fn() }),
  useSave: () => ({ saved: false, toggle: vi.fn() }),
}));
vi.mock('./follow-chip', () => ({ FollowChip: () => <button type="button">Follow</button> }));
vi.mock('./post-menu', () => ({ PostMenu: () => null }));
vi.mock('./share-button', () => ({ ShareButton: () => null }));

const DAY = 86_400_000;
const validTo = new Date(Date.now() + 12 * DAY).toISOString();
const post: OfferPost = {
  offer: {
    id: 'o1',
    kind: 'coupon',
    title: 'Festival coupon',
    poster: null,
    images: [],
    likeCount: 0,
    discountType: 'flat',
    discountLabel: '₹100 off',
    validTo,
    publishedAt: new Date(Date.now() - 2 * DAY).toISOString(),
  },
  coupon: { id: 'c1', remaining: 25, expiresAt: validTo },
  shop: { id: 's1', slug: 'shop', name: 'Ravi Stores', logo: null },
  liked: null,
  saved: null,
};
const toShop = () =>
  screen.queryAllByRole('link').filter((a) => a.getAttribute('href') === '/s/shop');

afterEach(cleanup);

describe('OfferCard (U-05, U-08)', () => {
  it('links to the shop, with its distance and Follow, in the feed', () => {
    const item = { ...post, following: false, ownShop: false } as FeedItem;
    render(<OfferCard item={item} distanceM={1200} />);
    expect(toShop()).toHaveLength(1);
    expect(screen.getByText('1.2 km')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Follow' })).toBeDefined();
  });

  it("has no Follow button on the caller's own shop's post", () => {
    render(<OfferCard item={{ ...post, following: null, ownShop: true }} distanceM={1200} />);
    expect(screen.queryByRole('button', { name: 'Follow' })).toBeNull();
  });

  it("leaves out on the shop's page what its header already says, and claims the coupon", () => {
    const onGetCoupon = vi.fn();
    render(<OfferCard onShopPage item={post} onGetCoupon={onGetCoupon} />);
    expect(screen.getAllByText('Ravi Stores').length).toBeGreaterThan(0);
    expect(toShop()).toHaveLength(0);
    expect(screen.queryByText(/ km$| m$/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Follow' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Get coupon' }));
    expect(onGetCoupon).toHaveBeenCalledWith(post);
  });

  it('links a claimed coupon to the wallet', () => {
    render(<OfferCard onShopPage claimed item={post} />);
    expect(screen.queryByRole('button', { name: 'Get coupon' })).toBeNull();
    expect(screen.getByRole('link', { name: 'In your wallet' }).getAttribute('href')).toBe(
      '/wallet',
    );
  });
});
