import { describe, expect, it } from 'vitest';
import { minBillNote } from './min-bill';

describe('minBillNote', () => {
  it('says the minimum bill, unless there is none or the title already ends with it', () => {
    expect(minBillNote(99900, 'New year special')).toBe('Minimum bill ₹999');
    expect(minBillNote(199900, '₹100 off on bills above ₹1,999')).toBeNull();
    expect(minBillNote(null, 'New year special')).toBeNull();
    expect(minBillNote(undefined)).toBeNull();
  });

  it("isn't fooled by another amount in the title", () => {
    expect(minBillNote(99900, '₹100 off on bills above ₹9,999')).toBe('Minimum bill ₹999');
    expect(minBillNote(99900, '₹999 sarees at half price')).toBe('Minimum bill ₹999');
  });
});
