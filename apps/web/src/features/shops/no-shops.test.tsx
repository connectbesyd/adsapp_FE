import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NoShops } from './no-shops';

const useTokenAlert = vi.hoisted(() => vi.fn());
const setRadius = vi.hoisted(() => vi.fn());
vi.mock('@/queries/actions', () => ({ useTokenAlert }));
vi.mock('@/lib/location', () => ({ locationStore: { setRadius } }));

const toggle = vi.fn();
const here = { lat: 10, lng: 76, radiusKm: 5 };

beforeEach(() => useTokenAlert.mockReturnValue({ on: false, busy: false, toggle }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('no shops in this distance (U-41)', () => {
  it('on Book a token offers a bigger distance and an alert', () => {
    render(<NoShops title="No shops within 5 km take tokens yet" further={10} alertAt={here} />);
    expect(
      screen.getByRole('heading', { name: 'No shops within 5 km take tokens yet' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Search within 10 km' }));
    expect(setRadius).toHaveBeenCalledWith(10);
    fireEvent.click(screen.getByRole('button', { name: 'Tell me when one starts' }));
    expect(useTokenAlert).toHaveBeenCalledWith(here);
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('shows that the alert is on', () => {
    useTokenAlert.mockReturnValue({ on: true, busy: false, toggle });
    render(<NoShops title="None" further={10} alertAt={here} />);
    expect(
      screen.getByRole('button', { name: 'We’ll tell you' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('at the largest distance only offers the alert', () => {
    render(<NoShops title="None" further={undefined} alertAt={{ ...here, radiusKm: 50 }} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('We’ll tell you when one starts.')).toBeTruthy();
  });

  it('on the other lists has no alert', () => {
    const { rerender } = render(<NoShops title="None" further={10} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    rerender(<NoShops title="None" further={undefined} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Try another place.')).toBeTruthy();
  });
});
