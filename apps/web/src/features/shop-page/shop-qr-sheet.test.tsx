import { isShopId } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { shopQrValue } from './shop-qr-sheet';

describe('shop QR code', () => {
  const id = '019b2a7e-4c1d-7f3a-9b2e-5d6c7a8b9c0d';

  it('holds the link to the shop by its id', () => {
    expect(shopQrValue(id)).toBe(`${env.siteUrl}/s/${id}`);
  });

  it('the shop page tells an id from a slug', () => {
    expect(isShopId(id)).toBe(true);
    expect(isShopId('city-bakery-x7k2')).toBe(false);
  });
});
