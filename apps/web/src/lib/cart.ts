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
  /** The size picked, for items with sizes; each size is its own line. */
  variantId?: string | null;
  /** e.g. "2 kg", shown after the name. */
  variantLabel?: string | null;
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

/** One line per item and size. */
export function lineKey(l: Pick<CartLine, 'itemId' | 'variantId'>): string {
  return `${l.itemId}/${l.variantId ?? ''}`;
}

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
  /**
   * Adds lines, on top of what is there for the same item and size. Answers
   * false when something was left out because the cart has no room for another line.
   */
  add(shop: ShopRef, added: CartLine[], replace = false): boolean {
    const cart = read();
    const base: Cart =
      cart && cart.shopId === shop.shopId && !replace ? cart : { ...shop, lines: [] };
    const lines = [...base.lines];
    let fits = true;
    for (const line of added) {
      const n = lines.findIndex((l) => lineKey(l) === lineKey(line));
      const had = lines[n]?.quantity ?? 0;
      const quantity = Math.min(ORDER_LIMITS.MAX_QUANTITY, had + line.quantity);
      if (n >= 0) lines[n] = { ...line, quantity };
      else if (lines.length < ORDER_LIMITS.MAX_LINES) lines.push({ ...line, quantity });
      else fits = false;
    }
    write({ ...base, lines });
    return fits;
  },
  /** `key` is `lineKey(line)`. */
  setQuantity(key: string, quantity: number) {
    const cart = read();
    if (!cart) return;
    const q = Math.min(ORDER_LIMITS.MAX_QUANTITY, Math.max(0, quantity));
    write({
      ...cart,
      lines: cart.lines
        .map((l) => (lineKey(l) === key ? { ...l, quantity: q } : l))
        .filter((l) => l.quantity > 0),
    });
  },
  /**
   * Drops what the server said is unavailable (ITEM_UNAVAILABLE): the exact
   * item + size `lines` when given, otherwise every line of `itemIds`.
   */
  remove(itemIds: string[], lines?: { itemId: string; variantId: string | null }[]) {
    const cart = read();
    if (!cart) return;
    const gone = lines?.length ? new Set(lines.map(lineKey)) : null;
    write({
      ...cart,
      lines: cart.lines.filter((l) => (gone ? !gone.has(lineKey(l)) : !itemIds.includes(l.itemId))),
    });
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
