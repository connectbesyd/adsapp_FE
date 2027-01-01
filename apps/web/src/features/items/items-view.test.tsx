import { type Item } from '@adsapp/shared';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { offerBadge } from './item-rows';
import { ItemsView } from './items-view';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/shop/items',
}));

afterEach(cleanup);

const item = (over: Partial<Item>): Item => ({
  id: 'i1',
  name: 'Coconut Kulfibar',
  description: null,
  category: 'Natural Foods',
  photo: null,
  price: 4000,
  offerPrice: null,
  discountPercent: null,
  isOfferItem: false,
  inStock: true,
  isHidden: false,
  optionNames: [],
  variants: [],
  extraGroups: [],
  createdAt: '2026-12-22T00:00:00.000Z',
  updatedAt: '2026-12-22T00:00:00.000Z',
  ...over,
});

const neera = item({
  id: 'i2',
  name: 'Coconut Neera Sugar',
  price: 19900,
  offerPrice: 16900,
  discountPercent: 15,
  isOfferItem: true,
  optionNames: ['Size'],
  variants: [
    {
      id: 'v1',
      options: ['250 g'],
      label: '250 g',
      price: 19900,
      offerPrice: 16900,
      discountPercent: 15,
      inStock: true,
    },
    {
      id: 'v2',
      options: ['500 g'],
      label: '500 g',
      price: 35000,
      offerPrice: null,
      discountPercent: null,
      inStock: true,
    },
  ],
});

function view(over: Partial<Parameters<typeof ItemsView>[0]> = {}) {
  const props: Parameters<typeof ItemsView>[0] = {
    items: [neera, item({})],
    itemsEnabled: true,
    total: 4,
    limit: 100,
    categories: [
      { name: 'Natural Foods', count: 2 },
      { name: 'Skin Care', count: 2 },
    ],
    search: '',
    onSearch: vi.fn(),
    category: null,
    onCategory: vi.fn(),
    more: { hasMore: false, loading: false, onLoad: vi.fn() },
    isOwner: true,
    searchItems: vi.fn(async () => []),
    upload: vi.fn(),
    onSave: vi.fn(),
    onQuick: vi.fn(async () => {}),
    onImport: vi.fn(),
    ...over,
  };
  render(<ItemsView {...props} />);
  return props;
}

describe('Items list (22 Dec 2026 design)', () => {
  it('shows the count, chips with counts, prices and offer badges', () => {
    view();
    expect(screen.getByText(/4 of 100 items/)).toBeTruthy();
    const chips = screen.getByRole('group', { name: 'Category' });
    expect(within(chips).getByRole('button', { name: 'All, 4 items', pressed: true })).toBeTruthy();
    expect(within(chips).getByRole('button', { name: 'Skin Care, 2 items' })).toBeTruthy();
    expect(screen.getAllByText('15% off').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Natural Foods · 2 choices').length).toBeGreaterThan(0);
  });

  it('filters by chip and search through the page (the server filters)', () => {
    const p = view();
    fireEvent.click(screen.getByRole('button', { name: 'Skin Care, 2 items' }));
    expect(p.onCategory).toHaveBeenCalledWith('Skin Care');
    fireEvent.change(screen.getByLabelText('Search items'), { target: { value: 'oil' } });
    expect(p.onSearch).toHaveBeenCalledWith('oil');
  });

  it('turns an item off at once and saves only its stock', async () => {
    const p = view();
    const sw = screen.getByRole('switch', { name: 'Coconut Kulfibar available for delivery' });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    await act(async () => {
      fireEvent.click(sw);
    });
    expect(p.onQuick).toHaveBeenCalledWith('i1', { inStock: false });
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });

  it('hides an item from the ⋯ menu', async () => {
    const p = view();
    fireEvent.click(screen.getByRole('button', { name: 'More options for Coconut Kulfibar' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Hide from customers' }));
    });
    expect(p.onQuick).toHaveBeenCalledWith('i1', { isHidden: true });
  });

  it('is read-only while the shop takes no orders', () => {
    view({ itemsEnabled: false });
    expect(screen.queryByRole('button', { name: /Add/ })).toBeNull();
    const sw = screen.getByRole('switch', { name: 'Coconut Kulfibar available for delivery' });
    expect(sw.hasAttribute('disabled')).toBe(true);
  });

  it('says when nothing matches and offers to show all', () => {
    const p = view({ items: [], search: 'xyz' });
    expect(screen.getByText('No items match')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show all items' }));
    expect(p.onSearch).toHaveBeenCalledWith('');
    expect(p.onCategory).toHaveBeenCalledWith(null);
  });

  it('badges "On offer" when only some choices have an offer price', () => {
    expect(offerBadge(neera)).toBe('15% off');
    const someOff = item({
      variants: [
        { ...neera.variants[1]! },
        { ...neera.variants[0]!, id: 'v3', price: 50000, offerPrice: 45000 },
      ],
    });
    expect(offerBadge(someOff)).toBe('On offer');
    expect(offerBadge(item({}))).toBeNull();
  });
});
