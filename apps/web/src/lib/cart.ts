'use client';

import { ORDER_LIMITS } from '@adsapp/shared';
import { useSyncExternalStore } from 'react';

/**
 * The cart (U-16): kept on this device, one shop at a time. Prices here are
 * only an estimate; the server re-prices the order and answers
 * PRICE_CHANGED if the total differs (PRD §1.1 rule 5).
 */
export interface CartLine {
  itemId: string;
  name: string;
  /** Unit price shown when added (offer price if any), paise. */
  price: number;
  quantity: number;
  photoUrl: string | null;
}

export interface Cart {
  shopId: string;
  shopSlug: string;
  shopName: string;
  lines: CartLine[];
}

const KEY = 'adsapp.cart';
const listeners = new Set<() => void>();
let cache: Cart | null | undefined;

function read(): Cart | null {
  if (cache !== undefined) return cache;
  if (typeof window === 'undefined') return null;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Cart | null;
    cache = raw && Array.isArray(raw.lines) && raw.lines.length > 0 ? raw : null;
  } catch {
    cache = null;
  }
  return cache;
}

function write(next: Cart | null) {
  cache = next && next.lines.length > 0 ? next : null;
  if (cache) window.localStorage.setItem(KEY, JSON.stringify(cache));
  else window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

type ShopRef = Pick<Cart, 'shopId' | 'shopSlug' | 'shopName'>;

export const cartStore = {
  get: read,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** False when the cart holds another shop's items: ask before replacing. */
  canAdd(shopId: string): boolean {
    const cart = read();
    return !cart || cart.shopId === shopId;
  },
  add(shop: ShopRef, line: Omit<CartLine, 'quantity'>, replace = false) {
    const cart = read();
    const base: Cart =
      cart && cart.shopId === shop.shopId && !replace ? cart : { ...shop, lines: [] };
    const existing = base.lines.find((l) => l.itemId === line.itemId);
    const lines = existing
      ? base.lines.map((l) =>
          l.itemId === line.itemId
            ? { ...l, quantity: Math.min(ORDER_LIMITS.MAX_QUANTITY, l.quantity + 1) }
            : l,
        )
      : [...base.lines, { ...line, quantity: 1 }].slice(0, ORDER_LIMITS.MAX_LINES);
    write({ ...base, lines });
  },
  setQuantity(itemId: string, quantity: number) {
    const cart = read();
    if (!cart) return;
    const q = Math.min(ORDER_LIMITS.MAX_QUANTITY, Math.max(0, quantity));
    write({
      ...cart,
      lines: cart.lines
        .map((l) => (l.itemId === itemId ? { ...l, quantity: q } : l))
        .filter((l) => l.quantity > 0),
    });
  },
  remove(itemIds: string[]) {
    const cart = read();
    if (cart) write({ ...cart, lines: cart.lines.filter((l) => !itemIds.includes(l.itemId)) });
  },
  clear: () => write(null),
};

export function useCart(): Cart | null {
  return useSyncExternalStore(cartStore.subscribe, read, () => null);
}

export function cartSubtotal(cart: Cart | null): number {
  return cart?.lines.reduce((sum, l) => sum + l.price * l.quantity, 0) ?? 0;
}

export function cartCount(cart: Cart | null): number {
  return cart?.lines.reduce((sum, l) => sum + l.quantity, 0) ?? 0;
}
