import { describe, expect, it } from 'vitest';
import { clock, distance, endsIn, haversine, phone, rupees } from './format';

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
  it('endsIn counts India calendar days, not 24-hour blocks', () => {
    const now = Date.parse('2026-12-14T20:00:00+05:30');
    expect(endsIn('2026-12-14T19:00:00+05:30', now)).toBe('Ended');
    expect(endsIn('2026-12-14T23:30:00+05:30', now)).toBe('Ends today');
    // Midnight tonight is still today; 9 AM tomorrow is tomorrow, though under 24 h away.
    expect(endsIn('2026-12-15T00:00:00+05:30', now)).toBe('Ends today');
    expect(endsIn('2026-12-15T09:00:00+05:30', now)).toBe('Ends tomorrow');
    expect(endsIn('2026-12-17T09:00:00+05:30', now)).toBe('Ends in 3 days');
    // Just after midnight in India (still the 14th in UTC).
    expect(endsIn('2026-12-15T10:00:00+05:30', Date.parse('2026-12-15T00:30:00+05:30'))).toBe('Ends today');
  });
  it('haversine is about right', () => {
    const d = haversine({ lat: 10.0159, lng: 76.3419 }, { lat: 10.0175, lng: 76.344 });
    expect(d).toBeGreaterThan(250);
    expect(d).toBeLessThan(350);
  });
});
