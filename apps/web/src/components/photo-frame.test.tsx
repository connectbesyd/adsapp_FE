import { type Media } from '@adsapp/shared';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { offerPhotos, PhotoFrame } from './photo-frame';

const photo = (n: number): Media => ({
  key: `shops/s1/poster/p${n}`,
  url: `https://cdn.test/p${n}/md.webp`,
  sizes: { sm: `https://cdn.test/p${n}/sm.webp`, md: `https://cdn.test/p${n}/md.webp`, lg: `https://cdn.test/p${n}/lg.webp` },
});

describe('offerPhotos', () => {
  it('uses all images in order, else the cover, else none', () => {
    expect(offerPhotos({ images: [photo(1), photo(2)], poster: photo(1) }).map((p) => p.key)).toEqual([photo(1).key, photo(2).key]);
    expect(offerPhotos({ images: [], poster: photo(9) })).toEqual([photo(9)]);
    expect(offerPhotos({ images: [], poster: null })).toEqual([]);
  });
});

describe('PhotoFrame', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows every photo with its position, and a next arrow but no previous on the first', () => {
    render(<PhotoFrame photos={[photo(1), photo(2), photo(3)]} alt="Sale" />);
    expect(screen.getAllByRole('img').map((i) => i.getAttribute('alt'))).toEqual(['Sale (1 of 3)', 'Sale (2 of 3)', 'Sale (3 of 3)']);
    expect(screen.getByRole('button', { name: 'Next photo' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Previous photo' })).toBeNull();
  });

  it('has no arrows for a single photo', () => {
    render(<PhotoFrame photos={[photo(1)]} alt="Sale" />);
    expect(screen.getByRole('img').getAttribute('alt')).toBe('Sale');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('a double tap likes and does not open; a single tap opens after a moment', () => {
    const onTap = vi.fn();
    const onDoubleTap = vi.fn();
    render(<PhotoFrame photos={[photo(1)]} alt="Sale" onTap={onTap} onDoubleTap={onDoubleTap} />);
    const img = screen.getByRole('img');

    fireEvent.click(img);
    fireEvent.click(img);
    act(() => void vi.advanceTimersByTime(1000));
    expect(onDoubleTap).toHaveBeenCalledTimes(1);
    expect(onTap).not.toHaveBeenCalled();

    fireEvent.click(img);
    expect(onTap).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(300));
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(onDoubleTap).toHaveBeenCalledTimes(1);
  });

  it('tiles: two posters fit with no arrows; a third adds a next arrow', () => {
    const { rerender } = render(<PhotoFrame layout="tiles" photos={[photo(1), photo(2)]} alt="Sale" />);
    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Next photo' })).toBeNull();
    rerender(<PhotoFrame layout="tiles" photos={[photo(1), photo(2), photo(3)]} alt="Sale" />);
    expect(screen.getByRole('button', { name: 'Next photo' })).toBeTruthy();
  });

  it('tiles: every poster gets the same fixed frame, even a single one', () => {
    render(<PhotoFrame layout="tiles" photos={[photo(1)]} alt="Sale" />);
    const frame = screen.getByRole('img').parentElement!;
    expect(frame.className).toContain('aspect-[4/5]');
    expect(frame.className).toContain('w-[calc((100%-12px)/2)]');
  });

  it('without a double-tap action a tap opens at once', () => {
    const onTap = vi.fn();
    render(<PhotoFrame photos={[photo(1)]} alt="Sale" onTap={onTap} />);
    fireEvent.click(screen.getByRole('img'));
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
