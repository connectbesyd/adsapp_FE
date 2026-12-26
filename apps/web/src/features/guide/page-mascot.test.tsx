import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { guideStore } from './guide-store';
import { PageMascot } from './page-mascot';

afterEach(() => {
  cleanup();
  act(() => guideStore.leave());
});

describe('PageMascot', () => {
  it('steps aside while the guide is open, so the mascot is never on the screen twice', () => {
    const { container } = render(<PageMascot instead={<b>pin</b>} />);
    const mascot = container.querySelector('img')!;
    expect(mascot.className).not.toContain('invisible');
    expect(screen.queryByText('pin')).toBeNull();
    act(() => guideStore.ask());
    expect(mascot.className).toContain('invisible');
    expect(screen.getByText('pin')).toBeTruthy();
    act(() => guideStore.finish());
    expect(mascot.className).not.toContain('invisible');
    expect(screen.queryByText('pin')).toBeNull();
  });
});
