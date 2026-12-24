import { type ShopCard } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import { premiumRowAfter } from './premium-shops';

const shops = Array.from({ length: 10 }, (_, i) => ({ id: String(i) }) as ShopCard);
const rows = (posts: number, list = shops) =>
  Array.from({ length: posts }, (_, i) => premiumRowAfter(i, posts, list)?.map((s) => s.id) ?? null)
    .map((ids, i) => [i, ids] as const)
    .filter(([, ids]) => ids);

describe('premiumRowAfter', () => {
  it('puts a row after post 3, then every 5 posts, without repeating a shop', () => {
    expect(rows(20)).toEqual([
      [2, ['0', '1', '2', '3', '4', '5', '6', '7']],
      [7, ['8', '9']],
    ]);
  });
  it('goes after the last post of a short feed', () => {
    expect(rows(1).map(([i]) => i)).toEqual([0]);
    expect(rows(2).map(([i]) => i)).toEqual([1]);
  });
  it('shows nothing without Premium shops', () => {
    expect(rows(20, [])).toEqual([]);
  });
});
