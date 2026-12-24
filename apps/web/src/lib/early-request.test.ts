import { buildUrl } from '@adsapp/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { feedQuery } from '@/queries/browse';
import { earlyScript, takeEarly } from './early-request';

const API = 'https://api.example.in';
const run = () => new Function(earlyScript(API))();
const save = (v: object) => localStorage.setItem('adsapp.location', JSON.stringify(v));
const place = { lat: 9.9312, lng: 76.2673, label: 'Kochi', source: 'gps' };
const filters = {
  type: 'all',
  category: null,
  openNow: false,
  appointments: false,
  delivery: false,
  discountType: null,
  sort: 'popular',
} as const;

describe("home's early requests", () => {
  const fetchMock = vi.fn(() => Promise.resolve(new Response('{}')));
  vi.stubGlobal('fetch', fetchMock);
  afterEach(() => {
    fetchMock.mockClear();
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('asks for exactly the addresses the app asks for, and hands each over once', () => {
    save({ location: place, radiusKm: 10 });
    run();
    const feed = buildUrl(API, '/browse/feed', feedQuery(place, 10, filters, 1));
    const banners = buildUrl(API, '/browse/banners', {
      lat: place.lat,
      lng: place.lng,
      radiusKm: 10,
    });
    expect(fetchMock.mock.calls.map((c) => (c as unknown[])[0])).toEqual([feed, banners]);
    expect(takeEarly(feed)).toBeInstanceOf(Promise);
    expect(takeEarly(feed)).toBeUndefined();
  });

  it('uses the default radius for an unknown one', () => {
    save({ location: place, radiusKm: 7 });
    run();
    expect(takeEarly(buildUrl(API, '/browse/feed', feedQuery(place, 5, filters, 1)))).toBeDefined();
  });

  it('does nothing when logged in, with filters, or without a place', () => {
    run();
    save({ location: place, radiusKm: 5 });
    localStorage.setItem('adsapp.session.user', '1');
    run();
    localStorage.removeItem('adsapp.session.user');
    window.history.replaceState(null, '', '/?type=coupons');
    run();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
