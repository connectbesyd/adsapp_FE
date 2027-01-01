import { type Item, type ItemInput } from '@adsapp/shared';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ItemForm } from './item-form';

beforeAll(() => {
  // Not in jsdom; the drop-down uses them.
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia ??= vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

const V1 = '0196f2a0-0000-7000-8000-0000000000c1';
const V2 = '0196f2a0-0000-7000-8000-0000000000c2';

const upload = vi.fn(async () => 'k');
const searchItems = vi.fn<(q: string) => Promise<Item[]>>(async () => []);
const type = (label: string | RegExp, value: string, n = 0) =>
  fireEvent.change(screen.getAllByLabelText(label)[n]!, { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const submit = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save item' }));
  });
};

const cake: Item = {
  id: 'i1',
  name: 'Cake',
  description: null,
  category: null,
  photo: null,
  price: 25000,
  offerPrice: null,
  discountPercent: null,
  isOfferItem: false,
  inStock: true,
  isHidden: false,
  optionNames: ['Size', 'Flavour'],
  variants: [
    {
      id: V1,
      options: ['500 g', 'Chocolate'],
      label: '500 g · Chocolate',
      price: 25000,
      offerPrice: null,
      discountPercent: null,
      inStock: true,
    },
    {
      id: V2,
      options: ['1 kg', 'Chocolate'],
      label: '1 kg · Chocolate',
      price: 45000,
      offerPrice: null,
      discountPercent: null,
      inStock: true,
    },
  ],
  extraGroups: [],
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:00.000Z',
};

describe('item form options (two options, 16 Dec 2026)', () => {
  it('builds every combination of the typed values and sends one variant per kept row', async () => {
    const onSubmit = vi.fn<(v: ItemInput) => Promise<void>>(async () => {});
    render(<ItemForm item={null} upload={upload} searchItems={searchItems} onSubmit={onSubmit} />);
    type(/^Name\W*$/, 'Cake');
    click('Add options');
    expect((screen.getByLabelText(/^Option 1 name/) as HTMLInputElement).value).toBe('Size');
    type('Size values', '500 g, 1 kg, 500 G');
    click('Add a second option');
    type(/^Option 2 name/, 'Flavour');
    type('Flavour values', 'Chocolate, Vanilla');
    click('Add combinations');
    expect(screen.getByText('4 combinations you sell (30 at most)')).toBeTruthy();
    // The owner doesn't sell 500 g Vanilla (rows: 500g·Choc, 500g·Van, 1kg·Choc, 1kg·Van).
    click('Remove row 2');
    ['250', '450', '400'].forEach((price, n) => type(/^Price/, price, n));
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const body = onSubmit.mock.calls[0]![0];
    expect(body.optionNames).toEqual(['Size', 'Flavour']);
    expect(body.price).toBeNull();
    expect(body.variants!.map((v) => [v.options, v.price])).toEqual([
      [['500 g', 'Chocolate'], 25000],
      [['1 kg', 'Chocolate'], 45000],
      [['1 kg', 'Vanilla'], 40000],
    ]);
  });

  it('opens a saved item with its rows and values, keeps ids, and adds only new combinations', async () => {
    const onSubmit = vi.fn<(v: ItemInput) => Promise<void>>(async () => {});
    render(<ItemForm item={cake} upload={upload} searchItems={searchItems} onSubmit={onSubmit} />);
    expect((screen.getByLabelText('Size values') as HTMLInputElement).value).toBe('500 g, 1 kg');
    expect((screen.getByLabelText('Flavour values') as HTMLInputElement).value).toBe('Chocolate');
    type('Flavour values', 'Chocolate, Vanilla');
    click('Add combinations');
    expect(screen.getByRole('status').textContent).toContain('Added 2 combinations');
    type(/^Price/, '220', 2);
    type(/^Price/, '400', 3);
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const body = onSubmit.mock.calls[0]![0];
    expect(body.variants!.map((v) => [v.id ?? null, v.options])).toEqual([
      [V1, ['500 g', 'Chocolate']],
      [V2, ['1 kg', 'Chocolate']],
      [null, ['500 g', 'Vanilla']],
      [null, ['1 kg', 'Vanilla']],
    ]);
  });

  it('shows a repeated combination on its row and does not send', async () => {
    const onSubmit = vi.fn<(v: ItemInput) => Promise<void>>(async () => {});
    render(<ItemForm item={cake} upload={upload} searchItems={searchItems} onSubmit={onSubmit} />);
    type(/^Size\W*$/, '500 G', 1);
    type(/^Flavour\W*$/, 'chocolate', 1);
    await submit();
    expect(await screen.findByText('500 G · chocolate is listed twice')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('removing the only option clears the rows and brings back the single price', () => {
    render(<ItemForm item={cake} upload={upload} searchItems={searchItems} onSubmit={vi.fn()} />);
    click('Remove option Flavour');
    expect(screen.queryByLabelText('Flavour values')).toBeNull();
    expect(screen.getAllByLabelText(/^Size\W*$/)).toHaveLength(2);
    click('Remove option Size');
    expect(screen.getByRole('button', { name: 'Add options' })).toBeTruthy();
    expect(screen.queryByText(/combinations? you sell/)).toBeNull();
  });
});

describe('extras (30 Dec 2026)', () => {
  const FRIES = '0196f2a0-0000-7000-8000-0000000000f1';
  const COLA = '0196f2a0-0000-7000-8000-0000000000f2';
  const L = '0196f2a0-0000-7000-8000-0000000000f3';
  const tea: Item = { ...cake, name: 'Burger', optionNames: [], variants: [], price: 19900 };
  const fries: Item = { ...tea, id: FRIES, name: 'Fries', price: 9900, offerPrice: 8900 };
  const cola: Item = {
    ...cake,
    id: COLA,
    name: 'Cola',
    variants: [{ ...cake.variants[0]!, id: L, label: 'Large', options: ['Large'], inStock: false }],
  };

  it('picks other items, one per size, and sends their ids', async () => {
    const onSubmit = vi.fn<(v: ItemInput) => Promise<void>>(async () => {});
    // The item itself comes back from the search too: it is not offered.
    searchItems.mockResolvedValue([tea, fries, cola]);
    render(<ItemForm item={tea} upload={upload} searchItems={searchItems} onSubmit={onSubmit} />);
    click('Add extras');
    type(/^Group 1 name/, 'Choose your sides');
    fireEvent.click(await screen.findByRole('button', { name: 'Add Fries' }));
    expect(screen.queryByRole('button', { name: 'Add Burger' })).toBeNull();
    // Picked ones leave the results.
    expect(screen.queryByRole('button', { name: 'Add Fries' })).toBeNull();
    click('Add Cola Large');
    // It is out of stock now, and says so.
    expect(screen.getByText('Hidden or out of stock: not shown')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Customers can pick'));
    fireEvent.click(screen.getByRole('option', { name: 'Only 1' }));
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0].extraGroups).toEqual([
      {
        name: 'Choose your sides',
        max: 1,
        choices: [
          { itemId: FRIES, variantId: null },
          { itemId: COLA, variantId: L },
        ],
      },
    ]);
  });

  it('keeps the saved ones, and can take them all off', async () => {
    const onSubmit = vi.fn<(v: ItemInput) => Promise<void>>(async () => {});
    const saved: Item = {
      ...tea,
      extraGroups: [
        {
          id: 'g1',
          name: 'Sides',
          max: 2,
          choices: [
            {
              itemId: FRIES,
              variantId: null,
              name: 'Fries',
              variantLabel: null,
              price: 8900,
              photoUrl: null,
              available: true,
            },
          ],
        },
      ],
    };
    render(<ItemForm item={saved} upload={upload} searchItems={searchItems} onSubmit={onSubmit} />);
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0].extraGroups).toEqual([
      { name: 'Sides', max: 2, choices: [{ itemId: FRIES, variantId: null }] },
    ]);
    click('Remove group Sides');
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    expect(onSubmit.mock.calls[1]![0].extraGroups).toEqual([]);
  });

  it('a group needs a name and an item; the messages show on it', async () => {
    const onSubmit = vi.fn<(v: ItemInput) => Promise<void>>(async () => {});
    searchItems.mockResolvedValue([]);
    render(<ItemForm item={tea} upload={upload} searchItems={searchItems} onSubmit={onSubmit} />);
    click('Add extras');
    expect(await screen.findByText('No other items yet. Add them first.')).toBeTruthy();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Name this group')).toBeTruthy();
    expect(screen.getByText('Add at least one item')).toBeTruthy();
  });
});
