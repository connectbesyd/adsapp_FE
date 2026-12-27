import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SuggestBox, suggestRows, type Suggestion } from './suggest-box';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

const ITEMS: Suggestion[] = [
  { key: 'a', label: 'Kollam', group: 'Districts' },
  { key: 'b', label: 'Kolar', group: 'Districts' },
  { key: 'c', label: 'Kolanchery', group: 'Places' },
];

function Box({ items = ITEMS, ...props }: Partial<Parameters<typeof SuggestBox>[0]>) {
  const [text, setText] = useState('');
  return <SuggestBox aria-label="Place" onPick={vi.fn()} {...props} items={items} value={text} onChange={setText} />;
}
const box = () => screen.getByRole('combobox', { name: 'Place' });

describe('SuggestBox', () => {
  it('opens on focus with a heading per group, and a tap takes a row', () => {
    const onPick = vi.fn();
    render(<Box onPick={onPick} />);
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.focus(box());
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(screen.getAllByText('Districts')).toHaveLength(1);
    fireEvent.click(screen.getByText('Kolar'));
    expect(onPick).toHaveBeenCalledWith(ITEMS[1]);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('moves with the arrow keys and takes the marked row with Enter', () => {
    const onPick = vi.fn();
    const onEnter = vi.fn();
    render(<Box onPick={onPick} onEnter={onEnter} />);
    fireEvent.focus(box());
    fireEvent.keyDown(box(), { key: 'ArrowDown' });
    fireEvent.keyDown(box(), { key: 'ArrowDown' });
    const marked = screen.getByRole('option', { selected: true });
    expect(marked.textContent).toBe('Kolar');
    expect(box().getAttribute('aria-activedescendant')).toBe(marked.id);
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(onPick).toHaveBeenCalledWith(ITEMS[1]);
    expect(onEnter).not.toHaveBeenCalled();
  });

  it('calls onEnter when no row is marked, and Escape only closes the list', () => {
    const onEnter = vi.fn();
    render(<Box onEnter={onEnter} />);
    fireEvent.change(box(), { target: { value: 'kol' } });
    fireEvent.keyDown(box(), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect((box() as HTMLInputElement).value).toBe('kol');
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledOnce();
  });

  it('says that it is searching, then that there is nothing', () => {
    const { rerender } = render(<Box items={[]} loading empty="No place." />);
    fireEvent.focus(box());
    expect(screen.getByText('Searching…')).toBeTruthy();
    rerender(<Box items={[]} empty="No place." />);
    expect(screen.getByText('No place.')).toBeTruthy();
    rerender(<Box items={[]} />);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('suggestRows', () => {
  const rows = [{ name: 'Bharath Cake Shop' }, { name: 'Ravi Fancy Store' }];
  const names = (text: string, fresh: boolean) => suggestRows(rows, text, fresh, (r) => r.name).map((r) => r.name);

  it('offers nothing without text, everything the API sent for this text', () => {
    expect(names(' ', true)).toEqual([]);
    expect(names('98765', true)).toHaveLength(2);
  });

  it('offers only rows that fit the text while the new list loads', () => {
    expect(names('rav', false)).toEqual(['Ravi Fancy Store']);
    expect(names('98765', false)).toEqual([]);
  });
});
