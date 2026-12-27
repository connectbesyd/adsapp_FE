import { type Media } from '@adsapp/shared';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { offerPhotos, PhotoFrame } from './photo-frame';

const photo = (n: number): Media => ({
  key: `shops/s1/poster/p${n}`,
  url: `https://cdn.test/p${n}/md.webp`,
  sizes: {
    sm: `https://cdn.test/p${n}/sm.webp`,
    md: `https://cdn.test/p${n}/md.webp`,
    lg: `https://cdn.test/p${n}/lg.webp`,
  },
});

/** The photo has loaded at this natural size. */
function loadAs(img: HTMLElement, natural: [number, number]) {
  Object.defineProperties(img, {
    naturalWidth: { value: natural[0], configurable: true },
    naturalHeight: { value: natural[1], configurable: true },
  });
  fireEvent.load(img);
}

describe('offerPhotos', () => {
  it('uses all images in order, else the cover, else none', () => {
    expect(
      offerPhotos({ images: [photo(1), photo(2)], poster: photo(1) }).map((p) => p.key),
    ).toEqual([photo(1).key, photo(2).key]);
    expect(offerPhotos({ images: [], poster: photo(9) })).toEqual([photo(9)]);
    expect(offerPhotos({ images: [], poster: null })).toEqual([]);
  });
});

/**
 * jsdom has no layout: give the photo strip a width. It shows one photo per 600 px, so the strip
 * scrolls when there is more than one.
 */
function fakeStripLayout() {
  const strip = (el: HTMLElement) => el.className.includes('snap-x');
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return strip(this) ? 600 : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return strip(this) ? this.children.length * 600 : 0;
  });
}

describe('PhotoFrame', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fakeStripLayout();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows every photo with its position, and a next arrow but no previous on the first', () => {
    render(<PhotoFrame photos={[photo(1), photo(2), photo(3)]} alt="Sale" />);
    expect(screen.getAllByRole('img').map((i) => i.getAttribute('alt'))).toEqual([
      'Sale (1 of 3)',
      'Sale (2 of 3)',
      'Sale (3 of 3)',
    ]);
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

  it("draws the shape the post's owner picked, never taller than 520 px", () => {
    const { container, rerender } = render(<PhotoFrame photos={[photo(1)]} alt="Sale" shape="square" />);
    const frame = () => container.firstElementChild as HTMLElement;
    const sizes = () => screen.getByRole('img').getAttribute('sizes');
    for (const cls of ['aspect-square', 'max-w-[520px]']) expect(frame().className).toContain(cls);
    expect(sizes()).toBe('(min-width: 640px) 520px, 100vw');

    // Wide runs across the whole card.
    rerender(<PhotoFrame photos={[photo(1)]} alt="Sale" shape="wide" />);
    expect(frame().className).toContain('aspect-video');
    expect(frame().className).not.toContain('max-w-');
    expect(sizes()).toMatch(/^\(min-width: 1364px\) 619px, .*, 100vw$/);
  });

  it('without a shape (older posts) the frame is 4:5, at most 416 px wide, whatever its photos are', () => {
    const { container, rerender } = render(<PhotoFrame photos={[photo(1)]} alt="Sale" />);
    const frame = () => container.firstElementChild as HTMLElement;
    for (const cls of ['aspect-[4/5]', 'max-w-[416px]', 'mx-auto', 'w-full']) expect(frame().className).toContain(cls);

    // A wide photo does not change it; it fills the frame, trimmed from the middle.
    const img = screen.getByRole('img');
    loadAs(img, [1600, 900]);
    expect(frame().className).toContain('aspect-[4/5]');
    expect(img.className).toContain('object-cover');
    expect(container.innerHTML).not.toContain('blur');

    // Several photos: the same frame, one at a time, with the count on every screen.
    rerender(<PhotoFrame photos={[photo(1), photo(2), photo(3)]} alt="Sale" />);
    expect(frame().className).toContain('aspect-[4/5]');
    for (const i of screen.getAllByRole('img')) expect(i.parentElement!.className).toContain('size-full');
    expect(screen.getByText('1/3').className).not.toContain('sm:hidden');

    // No photos: the placeholder has the same frame.
    rerender(<PhotoFrame photos={[]} alt="Sale" />);
    for (const cls of ['aspect-[4/5]', 'max-w-[416px]']) expect(frame().className).toContain(cls);
  });

  it('a single photo shows no count', () => {
    const { container } = render(<PhotoFrame photos={[photo(1)]} alt="Sale" />);
    expect(container.textContent).not.toContain('1/1');
  });

  it('asks for the size the screen needs, and loads lazily unless it is the priority photo', () => {
    const { rerender } = render(<PhotoFrame photos={[photo(1), photo(2)]} alt="Sale" />);
    const img = screen.getAllByRole('img')[0]!;
    expect(img.getAttribute('srcset')).toContain('https://cdn.test/p1/sm.webp 480w');
    expect(img.getAttribute('sizes')).toBe('(min-width: 640px) 416px, 100vw');
    expect(img.getAttribute('loading')).toBe('lazy');
    rerender(<PhotoFrame photos={[photo(1), photo(2)]} alt="Sale" priority />);
    expect(screen.getAllByRole('img')[0]!.getAttribute('loading')).toBe('eager');
    expect(screen.getAllByRole('img')[1]!.getAttribute('loading')).toBe('lazy');
  });

  it('without a double-tap action a tap opens at once', () => {
    const onTap = vi.fn();
    render(<PhotoFrame photos={[photo(1)]} alt="Sale" onTap={onTap} />);
    fireEvent.click(screen.getByRole('img'));
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
