import { beforeEach, describe, expect, it } from 'vitest';
import { cartCount, cartStore, cartSubtotal } from './cart';

const shopA = { shopId: 'a', shopSlug: 'shop-a', shopName: 'Shop A' };
const shopB = { shopId: 'b', shopSlug: 'shop-b', shopName: 'Shop B' };
const line = (id: string, price: number) => ({ itemId: id, name: id, price, photoUrl: null });

describe('cartStore', () => {
  beforeEach(() => cartStore.clear());

  it('adds and counts lines of one shop', () => {
    cartStore.add(shopA, line('x', 1000));
    cartStore.add(shopA, line('x', 1000));
    cartStore.add(shopA, line('y', 250));
    expect(cartCount(cartStore.get())).toBe(3);
    expect(cartSubtotal(cartStore.get())).toBe(2250);
  });

  it('holds one shop at a time', () => {
    cartStore.add(shopA, line('x', 1000));
    expect(cartStore.canAdd('b')).toBe(false);
    cartStore.add(shopB, line('z', 500), true);
    expect(cartStore.get()?.shopId).toBe('b');
    expect(cartCount(cartStore.get())).toBe(1);
  });

  it('caps quantity at 20 and drops lines at 0', () => {
    cartStore.add(shopA, line('x', 1000));
    cartStore.setQuantity('x', 99);
    expect(cartStore.get()?.lines[0]?.quantity).toBe(20);
    cartStore.setQuantity('x', 0);
    expect(cartStore.get()).toBeNull();
  });

  it('removes items the server said are unavailable', () => {
    cartStore.add(shopA, line('x', 1000));
    cartStore.add(shopA, line('y', 1000));
    cartStore.remove(['x']);
    expect(cartStore.get()?.lines.map((l) => l.itemId)).toEqual(['y']);
  });
});
