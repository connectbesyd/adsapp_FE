import { type Media } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShopPhotos } from './shop-photos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
afterEach(cleanup);

const photo = (key: string): Media => ({
  key,
  url: `/${key}.webp`,
  sizes: { sm: `/${key}-sm.webp`, md: `/${key}.webp`, lg: `/${key}-lg.webp` },
});

describe("the shop's photos in About", () => {
  it('opens the tapped photo full screen, and ✕ closes it', () => {
    render(<ShopPhotos photos={['a', 'b', 'c'].map(photo)} shopName="Kooyi" />);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Open photo 2 of 3' }));
    expect(screen.getByRole('dialog', { name: 'Photos of Kooyi' })).toBeTruthy();
    expect(screen.getByText('2 / 3')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
