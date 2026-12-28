import { addDays, todayIso } from '@adsapp/ui';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoardDays, boardWeek } from './board-days';

afterEach(cleanup);

describe('boardWeek', () => {
  const today = '2026-12-28';
  it('starts today and runs seven days, as customers see them', () => {
    expect(boardWeek(today, today)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(boardWeek('2027-01-03', today)[0]).toBe(today);
  });
  it('moves by whole weeks for a day outside them', () => {
    expect(boardWeek('2027-01-04', today)[0]).toBe('2027-01-04');
    expect(boardWeek('2026-12-27', today)[0]).toBe('2026-12-21');
    expect(boardWeek('2026-12-21', today)[0]).toBe('2026-12-21');
    expect(boardWeek('2026-12-20', today)[0]).toBe('2026-12-14');
  });
});

describe('BoardDays', () => {
  it('picks a day, goes a week on or back, and returns to today', () => {
    const today = todayIso();
    const onDate = vi.fn();
    const { rerender } = render(<BoardDays date={today} onDate={onDate} />);
    const tiles = screen.getAllByRole('radio');
    expect(tiles).toHaveLength(7);
    expect(tiles[0]!.getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Back to today' })).toBeNull();

    fireEvent.click(tiles[2]!);
    expect(onDate).toHaveBeenLastCalledWith(addDays(today, 2));
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(onDate).toHaveBeenLastCalledWith(addDays(today, 7));
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(onDate).toHaveBeenLastCalledWith(addDays(today, -7));

    rerender(<BoardDays date={addDays(today, 2)} onDate={onDate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to today' }));
    expect(onDate).toHaveBeenLastCalledWith(today);
  });
});
