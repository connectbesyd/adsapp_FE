import { beforeEach, describe, expect, it } from 'vitest';
import { cartCount, cartStore, cartSubtotal, lineKey } from './cart';

const shopA = { shopId: 'a', shopSlug: 'shop-a', shopName: 'Shop A' };
const shopB = { shopId: 'b', shopSlug: 'shop-b', shopName: 'Shop B' };
const line = (id: string, price: number) => ({
  itemId: id,
  name: id,
  price,
  photoUrl: null,
  quantity: 1,
});

describe('cartStore', () => {
  beforeEach(() => cartStore.clear());

  it('adds and counts lines of one shop', () => {
    cartStore.add(shopA, [line('x', 1000)]);
    cartStore.add(shopA, [line('x', 1000)]);
    cartStore.add(shopA, [line('y', 250)]);
    expect(cartCount(cartStore.get())).toBe(3);
    expect(cartSubtotal(cartStore.get())).toBe(2250);
  });

  it('holds one shop at a time', () => {
    cartStore.add(shopA, [line('x', 1000)]);
    expect(cartStore.canAdd('b')).toBe(false);
    cartStore.add(shopB, [line('z', 500)], true);
    expect(cartStore.get()?.shopId).toBe('b');
    expect(cartCount(cartStore.get())).toBe(1);
  });

  it('caps quantity at 20 and drops lines at 0', () => {
    cartStore.add(shopA, [line('x', 1000)]);
    cartStore.setQuantity(lineKey({ itemId: 'x' }), 99);
    expect(cartStore.get()?.lines[0]?.quantity).toBe(20);
    cartStore.setQuantity(lineKey({ itemId: 'x' }), 0);
    expect(cartStore.get()).toBeNull();
  });

  it('removes items the server said are unavailable', () => {
    cartStore.add(shopA, [line('x', 1000)]);
    cartStore.add(shopA, [line('y', 1000)]);
    cartStore.remove(['x']);
    expect(cartStore.get()?.lines.map((l) => l.itemId)).toEqual(['y']);
  });

  it('keeps each size of an item as its own line (14 Dec 2026)', () => {
    const tea = (variantId: string, label: string, price: number) => ({
      ...line('tea', price),
      variantId,
      variantLabel: label,
    });
    cartStore.add(shopA, [tea('v2', '2 kg', 45000)]);
    cartStore.add(shopA, [tea('v5', '5 kg', 110000)]);
    cartStore.add(shopA, [tea('v2', '2 kg', 45000)]);
    expect(cartStore.get()?.lines.map((l) => [l.variantLabel, l.quantity])).toEqual([
      ['2 kg', 2],
      ['5 kg', 1],
    ]);
    expect(cartSubtotal(cartStore.get())).toBe(200000);
    // The server names the exact size that is gone; the other size stays.
    cartStore.remove(['tea'], [{ itemId: 'tea', variantId: 'v5' }]);
    expect(cartStore.get()?.lines.map((l) => l.variantLabel)).toEqual(['2 kg']);
  });

  it('adds an item with its extras in one go, on top of what is there (30 Dec 2026)', () => {
    cartStore.add(shopA, [line('fries', 9900)]);
    const fits = cartStore.add(shopA, [
      { ...line('burger', 19900), quantity: 2 },
      { ...line('fries', 9900), quantity: 2 },
    ]);
    expect(fits).toBe(true);
    expect(cartStore.get()?.lines.map((l) => [l.itemId, l.quantity])).toEqual([
      ['fries', 3],
      ['burger', 2],
    ]);
    // Never more than 20 of one line.
    cartStore.add(shopA, [{ ...line('burger', 19900), quantity: 19 }]);
    expect(cartStore.get()?.lines[1]?.quantity).toBe(20);
  });

  it('says so when a line did not fit', () => {
    cartStore.add(
      shopA,
      Array.from({ length: 50 }, (_, i) => line(`i${i}`, 100)),
    );
    expect(cartStore.add(shopA, [line('one-more', 100)])).toBe(false);
    expect(cartStore.get()?.lines).toHaveLength(50);
    // More of one that is there still goes in.
    expect(cartStore.add(shopA, [line('i3', 100)])).toBe(true);
  });
});
