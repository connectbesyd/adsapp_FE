import { type ShopOrderPage } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import { mergeHead } from './shop';

const page = (ids: string[], nextCursor: string | null, placed = 0) =>
  ({ orders: ids.map((id) => ({ id })), nextCursor, counts: { placed, active: 0 } }) as unknown as ShopOrderPage;
const ids = (d: { pages: ShopOrderPage[] }) => d.pages.map((p) => p.orders.map((o) => o.id));

describe('mergeHead: polling page 1 of a long order list', () => {
  const old = { pages: [page(['8', '7', '6'], '6'), page(['5', '4'], null)], pageParams: [undefined, '6'] };

  it('adds a new order on top and loses none at the page edge', () => {
    const next = mergeHead(old, page(['9', '8', '7'], '7', 1));
    expect(ids(next)).toEqual([['9', '8', '7', '6'], ['5', '4']]);
    expect(next.pages[0]!.nextCursor).toBe('6');
    expect(next.pages[0]!.counts.placed).toBe(1);
  });

  it('drops an order that moved to another status, without doubling the ones pulled up', () => {
    expect(ids(mergeHead(old, page(['8', '6', '5'], '5')))).toEqual([['8', '6', '5'], ['4']]);
  });

  it('is just the new page when that is the whole list', () => {
    expect(ids(mergeHead(old, page(['8'], null)))).toEqual([['8']]);
  });
});
