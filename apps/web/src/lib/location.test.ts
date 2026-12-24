import { beforeEach, describe, expect, it } from 'vitest';
import { locationStore } from './location';

const gps = { lat: 10.0261, lng: 76.3083 };

describe('locationStore.nameGps', () => {
  beforeEach(() => {
    locationStore.setLocation({ ...gps, label: 'Current location', source: 'gps' });
  });

  it('names the GPS point and keeps its exact coordinates', () => {
    locationStore.nameGps(gps, 'Near Edapally, Ernakulam');
    expect(locationStore.get().location).toEqual({ ...gps, label: 'Near Edapally, Ernakulam', source: 'gps' });
  });

  it('ignores a late name when another place was picked meanwhile', () => {
    const picked = { lat: 9.59, lng: 76.52, label: 'Kottayam', source: 'search' } as const;
    locationStore.setLocation(picked);
    locationStore.nameGps(gps, 'Near Edapally, Ernakulam');
    expect(locationStore.get().location).toEqual(picked);
  });

  it('ignores the name of an older GPS point', () => {
    locationStore.setLocation({ lat: 9.59, lng: 76.52, label: 'Current location', source: 'gps' });
    locationStore.nameGps(gps, 'Near Edapally, Ernakulam');
    expect(locationStore.get().location?.label).toBe('Current location');
  });
});
