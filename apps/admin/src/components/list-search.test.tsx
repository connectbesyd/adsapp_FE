import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keepWithin, type ListSearch, nothingFound, useListSearch } from '@/lib/list-search';
import { ListSearchBox, SearchNote } from './list-search';

afterEach(cleanup);

const search = (over: Partial<ListSearch> = {}): ListSearch => ({ text: 'lak', onText: vi.fn(), q: 'lak', searching: false, closest: false, ...over });
const rows = [
  { id: 'p1', shop: 's1', name: 'Lakshmi Silks' },
  { id: 'p2', shop: 's1', name: 'Lakshmi Silks' },
  { id: 'p3', shop: 's2', name: 'Lakeside Cafe' },
];

function show(s: ListSearch) {
  const onPick = vi.fn();
  render(<ListSearchBox search={s} rows={rows} item={(r) => ({ key: r.shop, label: r.name })} heading="Shops" onPick={onPick} label="Search payments" placeholder="Shop" />);
  fireEvent.focus(screen.getByRole('combobox', { name: 'Search payments' }));
  return onPick;
}

describe('the search box above a list', () => {
  it('suggests each shop of the list once, and picking one tells the page', () => {
    const onPick = show(search());
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Lakshmi Silks', 'Lakeside Cafe']);
    screen.getByText('Shops');
    fireEvent.click(screen.getByRole('option', { name: 'Lakeside Cafe' }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ key: 's2', label: 'Lakeside Cafe' }));
  });

  it('while a new search loads, offers only rows that fit the new text', () => {
    show(search({ text: 'lakes', searching: true }));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Lakeside Cafe']);
  });

  it('says so when the rows are only the closest names', () => {
    const s = search({ q: 'Lakshmy', text: 'Lakshmy', closest: true });
    show(s);
    screen.getByText('Did you mean');
    render(<SearchNote search={s} />);
    screen.getByText(/Showing the closest names/);
  });
});

describe('what an empty list says', () => {
  it('names the search, and where else to look', () => {
    expect(nothingFound(search({ q: '' }), 'No payments.', 'Look under “All”.')).toEqual({ title: 'No payments.' });
    expect(nothingFound(search(), 'No payments.', 'Look under “All”.')).toEqual({ title: 'Nothing found for “lak”', body: 'Look under “All”.' });
    expect(nothingFound(search({ searching: true }), 'No payments.')).toEqual({ title: 'Searching…' });
  });
});

describe('useListSearch', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('asks the API once the typing stops, without the spaces around', () => {
    const { result } = renderHook(() => useListSearch());
    const list = { isPlaceholderData: false, data: { pages: [{ closest: true as const }] } };
    expect(result.current.of(list)).toMatchObject({ q: '', searching: false, closest: false });
    act(() => result.current.of(list).onText(' Asha '));
    expect(result.current.of(list)).toMatchObject({ text: ' Asha ', q: '', searching: true });
    act(() => void vi.advanceTimersByTime(300));
    expect(result.current.of(list)).toMatchObject({ q: 'Asha', searching: false, closest: true });
    expect(result.current.of({ ...list, isPlaceholderData: true })).toMatchObject({ searching: true, closest: false });
  });
});

it('a list keeps its rows for a new search, never for another tab', () => {
  const keep = keepWithin('pending');
  expect(keep('rows', { queryKey: ['approvals', 'pending', 'a'] })).toBe('rows');
  expect(keep('rows', { queryKey: ['approvals', 'approved', ''] })).toBeUndefined();
});
