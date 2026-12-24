import { type PublicItem } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ItemsSection, shopItemDomId } from './items-section';

afterEach(cleanup);

const v = (id: string, options: string[], price: number, inStock = true) => ({
  id,
  options,
  label: options.join(' · '),
  price,
  offerPrice: null,
  discountPercent: null,
  inStock,
});

const cake: PublicItem = {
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
  optionNames: ['Size', 'Flavour'],
  variants: [
    v('v1', ['500 g', 'Chocolate'], 25000),
    v('v2', ['1 kg', 'Chocolate'], 45000),
    v('v3', ['1 kg', 'Vanilla'], 40000, false),
  ],
};

const picked = () => screen.getAllByRole('radio', { checked: true }).map((r) => r.textContent);

describe('picking a combination (16 Dec 2026)', () => {
  it('starts on the first in-stock one and adds the one picked', () => {
    const onAdd = vi.fn();
    render(<ItemsSection items={[cake]} canOrder onAdd={onAdd} />);
    expect(picked()).toEqual(['500 g', 'Chocolate']);
    fireEvent.click(screen.getByRole('radio', { name: '1 kg' }));
    expect(picked()).toEqual(['1 kg', 'Chocolate']);
    expect(screen.getByText('₹450')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).toHaveBeenCalledWith(cake, cake.variants[1]);
  });

  it('an out-of-stock combination cannot be added; a value not sold with the others jumps to one that is', () => {
    render(<ItemsSection items={[cake]} canOrder onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Vanilla' }));
    // 500 g Vanilla isn't sold, so it moves to 1 kg Vanilla, which is out of stock.
    expect(picked()).toEqual(['1 kg', 'Vanilla']);
    expect(screen.getByText('Out of stock')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: '500 g' }));
    expect(picked()).toEqual(['500 g', 'Chocolate']);
  });

  it('one option shows a single chip row without its name', () => {
    const tea: PublicItem = {
      ...cake,
      id: 'i2',
      name: 'Tea powder',
      optionNames: ['Size'],
      variants: [v('t1', ['2 kg'], 50000), v('t2', ['5 kg'], 110000)],
    };
    render(<ItemsSection items={[tea]} canOrder onAdd={vi.fn()} />);
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    expect(screen.queryByText('Size')).toBeNull();
    expect(picked()).toEqual(['2 kg']);
  });
});

describe('in the cart: − count + (20 Dec 2026)', () => {
  const tea: PublicItem = { ...cake, id: 'i3', name: 'Tea', optionNames: [], variants: [] };

  it('shows the count in place of Add; + and − change it, − at 1 is a bin that removes', () => {
    const onSet = vi.fn();
    const { rerender } = render(
      <ItemsSection
        items={[tea]}
        canOrder
        onAdd={vi.fn()}
        quantities={{ 'i3/': 2 }}
        onSetQuantity={onSet}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Tea in cart' }).textContent).toContain('2');
    fireEvent.click(screen.getByRole('button', { name: 'One more Tea' }));
    expect(onSet).toHaveBeenLastCalledWith(tea, null, 3);
    fireEvent.click(screen.getByRole('button', { name: 'One less Tea' }));
    expect(onSet).toHaveBeenLastCalledWith(tea, null, 1);

    rerender(
      <ItemsSection
        items={[tea]}
        canOrder
        onAdd={vi.fn()}
        quantities={{ 'i3/': 1 }}
        onSetQuantity={onSet}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove Tea from cart' }));
    expect(onSet).toHaveBeenLastCalledWith(tea, null, 0);

    rerender(
      <ItemsSection items={[tea]} canOrder onAdd={vi.fn()} quantities={{}} onSetQuantity={onSet} />,
    );
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
  });

  it('marks the items opened from an offer\'s "Order item", as if tapped (22 Dec 2026)', () => {
    const { container } = render(
      <ItemsSection items={[cake, tea]} canOrder onAdd={vi.fn()} highlight={[tea.id]} />,
    );
    const marked = container.querySelectorAll('li[aria-current="true"]');
    expect(marked).toHaveLength(1);
    expect(marked[0]!.id).toBe(shopItemDomId(tea.id));
    expect(marked[0]!.textContent).toContain(tea.name);
  });
});
