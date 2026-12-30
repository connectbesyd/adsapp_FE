import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShopBox } from './shop-box';

const useShops = vi.fn();
vi.mock('@/lib/queries', () => ({ useShops: (...a: unknown[]) => useShops(...a) }));

const shop = (id: string, name: string) => ({ id, name, planCode: 'basic', status: 'live', place: null, signboardPhoto: null });
const answer = (shops: unknown[], closest?: true) => ({ isPending: false, isPlaceholderData: false, isError: false, data: { pages: [{ shops, closest }] } });

beforeEach(() => {
  vi.useFakeTimers();
  useShops.mockReturnValue(answer([shop('s1', 'City Bakery'), shop('s2', 'City Mobiles')]));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function type(text: string) {
  const box = screen.getByRole('combobox', { name: 'Search revenue by shop' });
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value: text } });
  act(() => void vi.advanceTimersByTime(400));
  return box as HTMLInputElement;
}

describe('ShopBox', () => {
  it('filters only by a shop that was picked', () => {
    const onChange = vi.fn();
    render(<ShopBox label="Search revenue by shop" value={null} onChange={onChange} />);
    const box = type('city');
    expect(useShops).toHaveBeenLastCalledWith({ q: 'city' }, true);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('option', { name: /City Mobiles/ }));
    expect(onChange).toHaveBeenCalledWith({ id: 's2', name: 'City Mobiles' });
    expect(box.value).toBe('City Mobiles');
  });

  it('takes the first one on Enter', () => {
    const onChange = vi.fn();
    render(<ShopBox label="Search revenue by shop" value={null} onChange={onChange} />);
    fireEvent.keyDown(type('city'), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith({ id: 's1', name: 'City Bakery' });
  });

  it('goes back to every shop when it is emptied, and keeps the picked name otherwise', () => {
    const onChange = vi.fn();
    render(<ShopBox label="Search revenue by shop" value={{ id: 's1', name: 'City Bakery' }} onChange={onChange} />);
    const box = type('something else');
    fireEvent.blur(box);
    expect(box.value).toBe('City Bakery');
    expect(onChange).not.toHaveBeenCalled();
    type('');
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
