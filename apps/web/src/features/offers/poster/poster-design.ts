import type { PhotoShape } from '@adsapp/shared';

/**
 * Poster maker for offer posts (12 Dec 2026): a shop owner without a photo
 * picks one of 5 templates and a colour theme and types the text. The browser
 * draws an image that is uploaded like any offer photo, so the server checks it
 * the same way (type, size, key) and feeds, shares and saved lists need nothing
 * new. The design itself isn't stored on the server.
 *
 * It is drawn in the post's own shape (27 Dec 2026), so a poster never changes
 * the shape of the photos beside it.
 */

export interface PosterSize {
  width: number;
  height: number;
}
export const POSTER_SIZES: Record<PhotoShape, PosterSize> = {
  tall: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
  wide: { width: 1600, height: 900 },
};

export const POSTER_TEMPLATES = ['bold', 'festive', 'minimal', 'badge', 'flash'] as const;
export type PosterTemplate = (typeof POSTER_TEMPLATES)[number];

export const TEMPLATE_NAMES: Record<PosterTemplate, string> = {
  bold: 'Bold',
  festive: 'Festive',
  minimal: 'Minimal',
  badge: 'Badge',
  flash: 'Flash sale',
};

export interface PosterTheme {
  name: string;
  /** Gradient start, the main colour. */
  a: string;
  /** Gradient end, darker; also the text colour on light backgrounds. */
  b: string;
  /** Light highlight: big text, ribbons, badges. Readable on `a` and `b`. */
  accent: string;
}

export const POSTER_THEMES = {
  royal: { name: 'Royal blue', a: '#3862fd', b: '#4a1fb8', accent: '#ffe08a' },
  sunset: { name: 'Sunset', a: '#ff6a1a', b: '#b0185f', accent: '#ffe08a' },
  ruby: { name: 'Ruby red', a: '#d7263d', b: '#6e0a22', accent: '#ffd166' },
  forest: { name: 'Forest green', a: '#13915f', b: '#0a4434', accent: '#d4ff3a' },
  ocean: { name: 'Ocean', a: '#0a7cc2', b: '#06327a', accent: '#9ee7f5' },
  rose: { name: 'Rose', a: '#e0457b', b: '#7d237f', accent: '#fff1a8' },
  gold: { name: 'Gold', a: '#a8781f', b: '#4f350b', accent: '#fff1c1' },
  night: { name: 'Night', a: '#2b3445', b: '#0b0b10', accent: '#e7bd5c' },
} as const satisfies Record<string, PosterTheme>;
export type PosterThemeId = keyof typeof POSTER_THEMES;
export const POSTER_THEME_IDS = Object.keys(POSTER_THEMES) as PosterThemeId[];

export const POSTER_TEXT_LIMITS = { top: 30, big: 24, details: 80, footer: 40 } as const;

export interface PosterDesign {
  template: PosterTemplate;
  theme: PosterThemeId;
  /** Small line at the top, e.g. "Festive sale". */
  top: string;
  /** The big text, e.g. "50% OFF". */
  big: string;
  /** What the offer is, e.g. "On all men's wear till Sunday". */
  details: string;
  /** Bottom line, the shop name by default. */
  footer: string;
}

export function defaultPosterDesign(v: {
  discountLabel?: string;
  title?: string;
  shopName?: string;
}): PosterDesign {
  const cut = (s: string | undefined, n: number) => (s ?? '').trim().slice(0, n);
  return {
    template: 'bold',
    theme: 'royal',
    top: 'Special offer',
    big: cut(v.discountLabel, POSTER_TEXT_LIMITS.big) || 'Big sale',
    details: cut(v.title, POSTER_TEXT_LIMITS.details),
    footer: cut(v.shopName, POSTER_TEXT_LIMITS.footer),
  };
}
