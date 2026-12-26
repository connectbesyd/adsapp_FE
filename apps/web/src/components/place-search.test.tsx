import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlaceSearch } from './place-search';

const usePlaces = vi.fn();
vi.mock('@/queries/community', () => ({
  usePlaces: (near: unknown, q: string) => usePlaces(near, q) as unknown,
}));

const place = {
  pincode: '682024',
  name: 'Edapally',
  district: 'Ernakulam',
  state: 'Kerala',
  lat: 10.02,
  lng: 76.31,
  radiusKm: 3,
  shopCount: 12,
  distanceKm: null,
};
const type = (value: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } });

describe('PlaceSearch', () => {
  afterEach(cleanup);
  beforeEach(() => {
    usePlaces
      .mockReset()
      .mockReturnValue({ data: { items: [place] }, isFetching: false, isError: false });
  });

  it('finds areas by name, without showing pincodes', async () => {
    render(<PlaceSearch near={null} onPick={vi.fn()} />);
    type('eda');
    expect(await screen.findByText('Edapally, Ernakulam')).toBeTruthy();
    expect(usePlaces).toHaveBeenLastCalledWith(null, 'eda');
    expect(screen.queryByText(/682024|PIN code/)).toBeNull();
  });

  it('does not search a number, and asks for the name', async () => {
    render(<PlaceSearch near={null} onPick={vi.fn()} />);
    type('682024');
    await new Promise((r) => setTimeout(r, 350));
    expect(usePlaces.mock.calls.every(([, q]) => q === '')).toBe(true);
    expect(screen.getByText('Type the name of the area, like Edappally.')).toBeTruthy();
  });

  it('says which spelling was searched for when the typed one matched nothing', async () => {
    usePlaces.mockReturnValue({
      data: { items: [place], correctedTo: 'edapally' },
      isFetching: false,
      isError: false,
    });
    render(<PlaceSearch near={null} onPick={vi.fn()} />);
    type('edapaly');
    expect(await screen.findByText('“edapally”')).toBeTruthy();
  });

  it('still finds pincodes in shop setup', async () => {
    render(<PlaceSearch byPincode near={null} onPick={vi.fn()} />);
    type('682024');
    expect(await screen.findByText(/682024 ·/)).toBeTruthy();
    expect(usePlaces).toHaveBeenLastCalledWith(null, '682024');
  });
});
