import { PHOTO_SHAPE_RATIO, PHOTO_SHAPES } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import {
  bestShape,
  CENTRED,
  clampCrop,
  cropRect,
  cropStyle,
  maxZoom,
  MIN_SIDE,
  moveCrop,
  tooSmall,
} from './photo-crop';

const landscape = { width: 4000, height: 3000 };
const portrait = { width: 1080, height: 1920 };

describe('cropRect', () => {
  it('cuts the middle of the photo in the shape, as large as it goes', () => {
    expect(cropRect(landscape, 'tall', CENTRED)).toEqual({
      x: 800,
      y: 0,
      width: 2400,
      height: 3000,
    });
    expect(cropRect(landscape, 'square', CENTRED)).toEqual({
      x: 500,
      y: 0,
      width: 3000,
      height: 3000,
    });
    expect(cropRect(landscape, 'wide', CENTRED)).toEqual({
      x: 0,
      y: 375,
      width: 4000,
      height: 2250,
    });
  });

  it('has the right shape and stays inside the photo wherever it is moved', () => {
    for (const photo of [landscape, portrait]) {
      for (const shape of PHOTO_SHAPES) {
        for (const [x, y, zoom] of [
          [0, 0, 1],
          [1, 1, 1.7],
          [0.3, 0.9, 2.5],
          [-5, 9, 99],
        ] as const) {
          const r = cropRect(photo, shape, { x, y, zoom });
          // To within a pixel of rounding on the shorter side.
          expect(Math.abs(r.width - r.height * PHOTO_SHAPE_RATIO[shape])).toBeLessThan(2);
          expect(r.x).toBeGreaterThanOrEqual(0);
          expect(r.y).toBeGreaterThanOrEqual(0);
          expect(r.x + r.width).toBeLessThanOrEqual(photo.width);
          expect(r.y + r.height).toBeLessThanOrEqual(photo.height);
          expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(MIN_SIDE);
        }
      }
    }
  });
});

describe('moving and zooming', () => {
  it('follows the finger, and stops at the edge of the photo', () => {
    // Dragging right by a tenth of the frame shows more of the left: 240 of 2,400 px.
    const moved = moveCrop(landscape, 'tall', CENTRED, 0.1, 0);
    expect(cropRect(landscape, 'tall', moved).x).toBe(800 - 240);
    const edge = moveCrop(landscape, 'tall', CENTRED, 5, 5);
    expect(cropRect(landscape, 'tall', edge)).toMatchObject({ x: 0, y: 0 });
  });

  it('never zooms in past what the server accepts, nor out past the frame', () => {
    const small = { width: 640, height: 800 };
    expect(maxZoom(small, 'tall')).toBe(640 / MIN_SIDE);
    expect(maxZoom(landscape, 'tall')).toBe(4);
    expect(clampCrop(small, 'tall', { ...CENTRED, zoom: 9 }).zoom).toBe(2);
    expect(clampCrop(small, 'tall', { ...CENTRED, zoom: 0.2 }).zoom).toBe(1);
  });

  it('knows when a photo is too small for a shape', () => {
    const photo = { width: 400, height: 500 };
    expect(tooSmall(photo, 'tall')).toBe(false);
    expect(tooSmall(photo, 'square')).toBe(false);
    // 400 px wide at 16:9 is only 225 px tall.
    expect(tooSmall(photo, 'wide')).toBe(true);
  });
});

describe('bestShape', () => {
  it.each([
    ['a wide phone banner', 1672, 941, 'wide'],
    ['a 4:3 phone photo on its side', 4032, 3024, 'wide'],
    ['a square picture', 1080, 1080, 'square'],
    ['a 4:3 phone photo held upright', 3024, 4032, 'tall'],
    ['a poster', 1080, 1350, 'tall'],
    ['a full-screen story', 1080, 1920, 'tall'],
  ] as const)('%s', (_, width, height, shape) => {
    expect(bestShape({ width, height })).toBe(shape);
  });

  it('never picks a shape the photo is too small for', () => {
    // Wide would keep the most, but only 281 px of height.
    expect(bestShape({ width: 500, height: 360 })).toBe('square');
    expect(bestShape({ width: 200, height: 100 })).toBe('tall');
  });
});

it('cropStyle shows in the frame exactly what cropRect cuts out', () => {
  const crop = clampCrop(landscape, 'wide', { x: 0.3, y: 0.6, zoom: 2 });
  const css = cropStyle(landscape, 'wide', crop);
  const rect = cropRect(landscape, 'wide', crop);
  const pct = (s: string) => Number.parseFloat(s) / 100;
  // The frame's left and top edge and its width, in photo pixels; the file is cut on whole ones.
  const shown = [
    (-pct(css.left) / pct(css.width)) * landscape.width,
    (-pct(css.top) / pct(css.height)) * landscape.height,
    landscape.width / pct(css.width),
  ];
  [rect.x, rect.y, rect.width].forEach((cut, i) => {
    expect(Math.abs(shown[i]! - cut)).toBeLessThanOrEqual(0.5);
  });
});
