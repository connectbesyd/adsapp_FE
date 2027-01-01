import { describe, expect, it, vi } from 'vitest';
import { termList } from './coupon-offer-view';

vi.mock('@/queries/actions', () => ({ useFollow: vi.fn() }));

describe('termList: the ticked terms of a coupon', () => {
  it('starts with the minimum bill', () => {
    expect(termList('Not with other offers.', null, 99900)).toEqual([
      'Minimum bill ₹999',
      'Not with other offers',
      'One coupon per customer',
    ]);
    expect(termList(null, null, null)).toEqual(['One coupon per customer']);
  });

  it("doesn't repeat what the owner already wrote", () => {
    expect(termList('Minimum bill ₹999. One per customer.', null, 99900)).toEqual([
      'Minimum bill ₹999',
      'One per customer',
    ]);
  });

  it('still shows the real amount when the owner wrote another one', () => {
    expect(termList('Minimum bill ₹500', null, 99900)[0]).toBe('Minimum bill ₹999');
  });
});
