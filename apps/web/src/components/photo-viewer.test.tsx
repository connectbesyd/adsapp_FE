import { type Media } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhotoViewer } from './photo-viewer';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const photo: Media = {
  key: 'k',
  url: '/p.webp',
  sizes: { sm: '/p-sm.webp', md: '/p.webp', lg: '/p-lg.webp' },
};

describe('Photo viewer "Order item" (22 Dec 2026)', () => {
  it("goes to the item in place of the viewer's history step, never stepping back", () => {
    vi.useFakeTimers();
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const href = '/s/ravi?tab=items&item=01a1f50b-0a7a-707b-aa33-37f2d15d148b';
    const { unmount } = render(
      <PhotoViewer
        photos={[photo]}
        start={0}
        alt="Glass bangles"
        link={{ href, label: 'Order item' }}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Order item' }));
    expect(replace).toHaveBeenCalledWith(href);
    unmount();
    vi.runAllTimers();
    expect(back).not.toHaveBeenCalled();
  });

  it('closing with ✕ still drops its history step', () => {
    vi.useFakeTimers();
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const { unmount } = render(
      <PhotoViewer photos={[photo]} start={0} alt="Glass bangles" onClose={vi.fn()} />,
    );
    unmount();
    vi.runAllTimers();
    expect(back).toHaveBeenCalledTimes(1);
  });
});
