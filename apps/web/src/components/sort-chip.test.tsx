import { Chip, filterChip, SearchSelect } from '@adsapp/ui';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SortChip } from './sort-chip';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});
afterEach(cleanup);

const OPTIONS = [
  { value: 'popular', label: 'Popular', hint: 'Most liked first' },
  { value: 'newest', label: 'Newest', hint: 'Latest first' },
] as const;
const has = (el: HTMLElement, classes: string) =>
  classes.split(' ').filter((c) => !el.classList.contains(c));

describe('filter buttons', () => {
  it('look the same as a button, a drop-down and Sort by, off and on', () => {
    for (const on of [false, true]) {
      render(
        <>
          <Chip selected={on}>Open now</Chip>
          <SearchSelect
            aria-label="Category"
            variant="chip"
            value={on ? 'food' : ''}
            onChange={vi.fn()}
            triggerText="Food"
            options={[{ value: 'food', label: 'Food' }]}
          />
          <SortChip
            options={[...OPTIONS]}
            usual="popular"
            value={on ? 'newest' : 'popular'}
            onChange={vi.fn()}
          />
        </>,
      );
      const buttons = [/Open now/, /Food/, on ? /Newest/ : /Sort by/].map(
        (name) => screen.getAllByRole('button', { name })[0]!,
      );
      for (const b of buttons) expect(has(b, filterChip(on))).toEqual([]);
      cleanup();
    }
  });
});

describe('SortChip', () => {
  it('says "Sort by" for the usual order and picks another from the sheet', () => {
    const onChange = vi.fn();
    render(
      <SortChip options={[...OPTIONS]} usual="popular" value="popular" onChange={onChange} />,
    );
    const button = screen.getByRole('button', { name: 'Sort by' });
    expect(button.getAttribute('aria-pressed')).toBeNull();
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('radio', { name: /Newest/ }));
    expect(onChange).toHaveBeenCalledWith('newest');
  });

  it('names the order and stays white where the page has no usual order', () => {
    render(<SortChip options={[...OPTIONS]} value="newest" onChange={vi.fn()} />);
    expect(has(screen.getByRole('button', { name: 'Newest' }), filterChip(false))).toEqual([]);
  });
});
