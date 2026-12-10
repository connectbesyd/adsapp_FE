import { describe, expect, it } from 'vitest';
import { clock, distance, haversine, phone, rupees } from './format';

describe('format', () => {
  it('rupees with Indian grouping', () => {
    expect(rupees(5000)).toBe('₹50');
    expect(rupees(1626536)).toBe('₹16,265.36');
    expect(rupees(10000000)).toBe('₹1,00,000');
  });
  it('distance', () => {
    expect(distance(320)).toBe('300 m');
    expect(distance(2400)).toBe('2.4 km');
    expect(distance(14600)).toBe('15 km');
  });
  it('clock and phone', () => {
    expect(clock('09:00')).toBe('9 AM');
    expect(clock('21:30')).toBe('9:30 PM');
    expect(phone('+919876543210')).toBe('+91 98765 43210');
  });
  it('haversine is about right', () => {
    const d = haversine({ lat: 10.0159, lng: 76.3419 }, { lat: 10.0175, lng: 76.344 });
    expect(d).toBeGreaterThan(250);
    expect(d).toBeLessThan(350);
  });
});
