import { type Category, type ShopCard } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PremiumShopsRow } from './premium-shops';

vi.mock('@/queries/actions', () => ({ useLike: () => ({ liked: false, toggle: vi.fn() }) }));
afterEach(cleanup);

const at = { lat: 10, lng: 76 };
const shop = (validTo?: string) =>
  ({
    id: 's1',
    slug: 'coastal-stores',
    name: 'Coastal Stores',
    category: { slug: 'grocery', name: 'Grocery & Supermarket' },
    location: at,
    isOpenNow: false,
    topOffer: { id: 'o1', title: 'On your monthly shopping', discountLabel: '₹50 off', poster: null, likeCount: 0, liked: null, validTo },
  }) as unknown as ShopCard;
const categories = [{ id: 'c1', slug: 'grocery', name: 'Grocery & Supermarket', icon: 'shopping-basket' }] as Category[];
const ticket = (validTo?: string) => {
  const { container } = render(<PremiumShopsRow shops={[shop(validTo)]} origin={at} categories={categories} />);
  return { link: screen.getByRole('link'), picture: container.querySelector('img') };
};

describe('a "Top offers" ticket', () => {
  it('shows the discount, the title, when it ends, the shop and its category picture', () => {
    const { link, picture } = ticket('2026-12-31T18:29:00.000Z');
    expect(link.getAttribute('href')).toBe('/s/coastal-stores/offers/o1');
    for (const text of ['₹50 off', 'On your monthly shopping', 'Closed', 'Ends 31 Dec', 'Coastal Stores', 'Grocery'])
      expect(screen.getByText(text)).toBeTruthy();
    expect(picture?.getAttribute('src')).toContain('/categories/shopping-basket.webp');
    expect(screen.getByRole('button', { name: 'Like On your monthly shopping' })).toBeTruthy();
  });

  it('leaves the end date out when the API does not send it yet', () => {
    expect(ticket().link.textContent).not.toContain('Ends');
  });
});
