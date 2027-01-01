import { type ItemExtra, type PublicItem } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ItemsSection, shopItemDomId } from './items-section';

// jsdom's <dialog> has no showModal / close of its own.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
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
  description: 'Baked every morning.',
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
const tea: PublicItem = { ...cake, id: 'i3', name: 'Tea', optionNames: [], variants: [] };

const picked = () => screen.getAllByRole('radio', { checked: true }).map((r) => r.textContent);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('the card (30 Dec 2026)', () => {
  it('Add puts an item with nothing to choose straight in the cart', () => {
    const onAdd = vi.fn();
    render(<ItemsSection items={[tea]} canOrder onAdd={onAdd} />);
    click('Add Tea');
    expect(onAdd).toHaveBeenCalledWith(tea, null, 1, []);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the old price above the new one, and "From" when sizes differ in price', () => {
    const offer = { ...tea, price: 9900, offerPrice: 6900, discountPercent: 30 };
    render(<ItemsSection items={[offer, cake]} canOrder onAdd={vi.fn()} />);
    const [first, second] = screen.getAllByRole('listitem');
    expect(first!.textContent).toContain('₹99₹69');
    expect(first!.textContent).toContain('30% off');
    expect(first!.textContent).not.toContain('From');
    expect(second!.textContent).toContain('From ₹250');
  });

  it('tapping the card shows the item, also in a shop that takes no orders', () => {
    const onItemTap = vi.fn();
    render(<ItemsSection items={[tea]} canOrder={false} onAdd={vi.fn()} onItemTap={onItemTap} />);
    expect(screen.queryByRole('button', { name: 'Add Tea' })).toBeNull();
    click('Tea');
    expect(onItemTap).toHaveBeenCalledWith(tea);
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.getByText('Baked every morning.')).toBeTruthy();
    expect(sheet.queryByRole('button', { name: /Add item/ })).toBeNull();
  });

  it('says so when it is out of stock, for an item and for one with every size gone', () => {
    const gone = { ...cake, variants: cake.variants.map((x) => ({ ...x, inStock: false })) };
    render(<ItemsSection items={[{ ...tea, inStock: false }, gone]} canOrder onAdd={vi.fn()} />);
    expect(screen.getAllByText('Out of stock')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /^Add/ })).toBeNull();
  });

  it('shows free delivery only when there is a limit to reach', () => {
    const props = { items: [tea], canOrder: true, onAdd: vi.fn() };
    const { rerender } = render(<ItemsSection {...props} freeDeliveryAbove={9900} />);
    expect(screen.getByText(/Free delivery above\s+₹99/)).toBeTruthy();
    rerender(<ItemsSection {...props} freeDeliveryAbove={null} />);
    expect(screen.queryByText(/Free delivery/)).toBeNull();
  });
});

describe('picking a combination in the sheet (16 Dec 2026)', () => {
  it('starts on the first in-stock one and adds the one picked', () => {
    const onAdd = vi.fn();
    render(<ItemsSection items={[cake]} canOrder onAdd={onAdd} />);
    click('Add Cake');
    expect(onAdd).not.toHaveBeenCalled();
    expect(picked()).toEqual(['500 g', 'Chocolate']);
    fireEvent.click(screen.getByRole('radio', { name: '1 kg' }));
    expect(picked()).toEqual(['1 kg', 'Chocolate']);
    click('One more Cake');
    click('Add item | ₹900');
    expect(onAdd).toHaveBeenCalledWith(cake, cake.variants[1], 2, []);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('an out-of-stock combination cannot be added; a value not sold with the others jumps to one that is', () => {
    render(<ItemsSection items={[cake]} canOrder onAdd={vi.fn()} />);
    click('Add Cake');
    fireEvent.click(screen.getByRole('radio', { name: 'Vanilla' }));
    // 500 g Vanilla isn't sold, so it moves to 1 kg Vanilla, which is out of stock.
    expect(picked()).toEqual(['1 kg', 'Vanilla']);
    expect(screen.getByRole('button', { name: 'Out of stock' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('radio', { name: '500 g' }));
    expect(picked()).toEqual(['500 g', 'Chocolate']);
  });

  it('counts what is in the cart already towards the most of one item', () => {
    render(<ItemsSection items={[tea]} canOrder onAdd={vi.fn()} quantities={{ 'i3/': 19 }} />);
    click('Tea');
    expect(screen.getByText('19 in your cart already')).toBeTruthy();
    const more = within(screen.getByRole('dialog')).getByRole('button', { name: 'One more Tea' });
    expect(more).toHaveProperty('disabled', true);
  });
});

describe('extras in the sheet (30 Dec 2026)', () => {
  const extra = (itemId: string, name: string, price: number): ItemExtra => ({
    itemId,
    variantId: null,
    name,
    variantLabel: null,
    price,
    photoUrl: null,
    available: true,
  });
  const sides = [extra('a', 'Fries', 13900), extra('b', 'Slaw', 8900), extra('c', 'Rice', 9900)];
  const drinks = [extra('d', 'Cola', 5000), extra('e', 'Soda', 4000)];
  const burger: PublicItem = {
    ...tea,
    id: 'i4',
    name: 'Burger',
    price: 9900,
    extraGroups: [
      { id: 'g1', name: 'Choose your sides', max: 2, choices: sides },
      { id: 'g2', name: 'Drinks', max: 15, choices: drinks },
    ],
  };
  const tick = (name: RegExp) => fireEvent.click(screen.getByRole('checkbox', { name }));

  it('adds the ticked ones with the item, and the button shows the whole price', () => {
    const onAdd = vi.fn();
    render(<ItemsSection items={[burger]} canOrder onAdd={onAdd} />);
    click('Add Burger');
    expect(screen.getByText('Select up to 2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add item | ₹99' })).toBeTruthy();
    tick(/Fries/);
    tick(/Cola/);
    click('One more Burger');
    click('Add item | ₹576'); // (99 + 139 + 50) × 2
    expect(onAdd).toHaveBeenCalledWith(burger, null, 2, [sides[0], drinks[0]]);
  });

  it('stops at the most the shop allows', () => {
    render(<ItemsSection items={[burger]} canOrder onAdd={vi.fn()} />);
    click('Add Burger');
    tick(/Fries/);
    tick(/Slaw/);
    expect(screen.getByRole('checkbox', { name: /Rice/ })).toHaveProperty('disabled', true);
    tick(/Slaw/);
    expect(screen.getByRole('checkbox', { name: /Rice/ })).toHaveProperty('disabled', false);
  });

  it('"Select all" is there when every one can be picked, and turns into "Clear all"', () => {
    render(<ItemsSection items={[burger]} canOrder onAdd={vi.fn()} />);
    click('Add Burger');
    expect(screen.getAllByRole('button', { name: 'Select all' })).toHaveLength(1);
    click('Select all');
    expect(screen.getByRole('button', { name: 'Add item | ₹189' })).toBeTruthy();
    click('Clear all');
    expect(screen.getByRole('button', { name: 'Add item | ₹99' })).toBeTruthy();
  });

  it('with only one allowed, the next one takes its place', () => {
    const one = { ...burger, extraGroups: [{ ...burger.extraGroups![0]!, max: 1 }] };
    render(<ItemsSection items={[one]} canOrder onAdd={vi.fn()} />);
    click('Add Burger');
    tick(/Fries/);
    tick(/Rice/);
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Add item | ₹198' })).toBeTruthy();
  });
});

describe('in the cart: − count + (20 Dec 2026)', () => {
  it('shows the count in place of Add; + and − change it, − at 1 is a bin that removes', () => {
    const onSet = vi.fn();
    const props = { items: [tea], canOrder: true, onAdd: vi.fn(), onSetQuantity: onSet };
    const { rerender } = render(<ItemsSection {...props} quantities={{ 'i3/': 2 }} />);
    expect(screen.queryByRole('button', { name: 'Add Tea' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Tea in cart' }).textContent).toContain('2');
    click('One more Tea');
    expect(onSet).toHaveBeenLastCalledWith(tea, null, 3);
    click('One less Tea');
    expect(onSet).toHaveBeenLastCalledWith(tea, null, 1);

    rerender(<ItemsSection {...props} quantities={{ 'i3/': 1 }} />);
    click('Remove Tea from cart');
    expect(onSet).toHaveBeenLastCalledWith(tea, null, 0);

    rerender(<ItemsSection {...props} quantities={{}} />);
    expect(screen.getByRole('button', { name: 'Add Tea' })).toBeTruthy();
  });

  it('one size in the cart shows its count, name and price; several open the sheet', () => {
    const onSet = vi.fn();
    const props = { items: [cake], canOrder: true, onAdd: vi.fn(), onSetQuantity: onSet };
    const { rerender } = render(<ItemsSection {...props} quantities={{ 'i1/v2': 1 }} />);
    // Its own price, not "From" the cheapest size.
    expect(screen.getByRole('listitem').textContent).toContain('1 kg · Chocolate₹450');
    click('One more Cake 1 kg · Chocolate');
    expect(onSet).toHaveBeenLastCalledWith(cake, cake.variants[1], 2);

    rerender(<ItemsSection {...props} quantities={{ 'i1/v1': 1, 'i1/v2': 2 }} />);
    click('3 in cart');
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('1 × 500 g · Chocolate in your cart already')).toBeTruthy();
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
