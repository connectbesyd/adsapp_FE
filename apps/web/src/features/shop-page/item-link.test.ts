import { describe, expect, it } from 'vitest';
import { focusedItemIds, orderItemsHref, orderItemsLink } from './item-link';

const A = '01a1f50b-0a7a-707b-aa33-37f2d15d148b';
const B = '01a1f50b-0a7a-707b-aa33-37f2d15d148c';

describe('Order item links (22 Dec 2026)', () => {
  it("opens the shop's items at the linked items", () => {
    expect(orderItemsHref('ravis-fancy-store', [A])).toBe(
      `/s/ravis-fancy-store?tab=items&item=${A}`,
    );
    expect(orderItemsLink('s', [{ id: A }])).toEqual({
      href: `/s/s?tab=items&item=${A}`,
      label: 'Order item',
    });
    expect(orderItemsLink('s', [{ id: A }, { id: B }])?.label).toBe('Order items');
  });

  it('has no button for a post without items', () => {
    expect(orderItemsLink('s', [])).toBeUndefined();
    expect(orderItemsLink('s', undefined)).toBeUndefined();
  });

  it('reads only real ids from the link', () => {
    expect(focusedItemIds(`${A},nope,${B},<script>`)).toEqual([A, B]);
    expect(focusedItemIds(null)).toEqual([]);
  });
});
