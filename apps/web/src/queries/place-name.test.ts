import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchPlaceName } from './community';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api', () => ({ userApi: { get } }));

const at = { lat: 10.02612, lng: 76.30834 };

describe('fetchPlaceName', () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({
      place: { name: 'Edappally', district: 'Ernakulam' },
    });
  });

  it('names a precise point, sending it rounded to about 100 m', async () => {
    expect(await fetchPlaceName({ ...at, accuracy: 20 })).toBe('Near Edappally, Ernakulam');
    expect(get.mock.calls[0]![1]).toMatchObject({ query: { lat: 10.026, lng: 76.308 } });
  });

  it('gives only the district for a rough point', async () => {
    expect(await fetchPlaceName({ ...at, accuracy: 3000 })).toBe('Ernakulam district');
  });

  it('gives nothing when the server knows no place there', async () => {
    get.mockResolvedValue({ place: null });
    expect(await fetchPlaceName(at)).toBeNull();
  });
});
