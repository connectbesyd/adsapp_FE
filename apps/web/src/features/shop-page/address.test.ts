import type { PublicShop } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import { addressText } from './address';

const shop = {
  addressLine: 'MG Road',
  landmark: 'the temple',
  place: { name: 'Pallipad', district: 'Alappuzha', pincode: '690512' },
  pincode: '690512',
} as Pick<PublicShop, 'addressLine' | 'landmark' | 'place' | 'pincode'>;

describe('address card', () => {
  it('location on: how far, then where', () => {
    expect(addressText(shop, 1900)).toEqual({
      title: '1.9 km away',
      subtitle: 'Pallipad, Alappuzha',
      landmark: 'Near the temple',
      lines: ['MG Road', 'Pallipad, Alappuzha, 690512'],
    });
  });

  it('location off: the place itself', () => {
    expect(addressText(shop, null)).toMatchObject({ title: 'Pallipad', subtitle: 'Alappuzha' });
  });

  it('a town with its district’s name is said once', () => {
    const kochi = {
      ...shop,
      place: { ...shop.place!, name: 'Ernakulam', district: 'Ernakulam', pincode: '682011' },
    };
    expect(addressText(kochi, null)).toMatchObject({
      title: 'Ernakulam',
      subtitle: null,
      lines: ['MG Road', 'Ernakulam, 682011'],
    });
    expect(addressText(kochi, 300).subtitle).toBe('Ernakulam');
  });

  it('keeps the owner’s own "Opposite …", and copes with parts that are missing', () => {
    expect(addressText({ ...shop, landmark: 'Opposite KSRTC' }, null).landmark).toBe('Opposite KSRTC');
    expect(addressText({ ...shop, landmark: 'Atlas Jewellers' }, null).landmark).toBe(
      'Near Atlas Jewellers',
    );
    expect(
      addressText({ addressLine: null, landmark: ' ', place: null, pincode: '690512' }, null),
    ).toEqual({ title: 'Address', subtitle: null, landmark: null, lines: ['690512'] });
  });
});
