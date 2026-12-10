import { type Media } from '@adsapp/shared';

/**
 * Generated placeholder images for the design phase (PRD §8, step 2). They
 * stand in for CDN images until screens are connected to the API.
 */
function svgMedia(key: string, svg: string): Media {
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return { key, url, sizes: { sm: url, md: url, lg: url } };
}

function esc(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

/** A 4:5 offer poster: gradient, big headline, small line. */
export function poster(key: string, headline: string, line: string, from: string, to: string): Media {
  return svgMedia(
    key,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="800" height="1000" fill="url(#g)"/><circle cx="640" cy="760" r="300" fill="#fff" opacity=".12"/><circle cx="120" cy="160" r="160" fill="#fff" opacity=".1"/><text x="64" y="420" font-family="Georgia,serif" font-size="104" font-weight="700" fill="#fff">${esc(headline)}</text><text x="68" y="500" font-family="Arial,sans-serif" font-size="40" letter-spacing="6" fill="#fff" opacity=".9">${esc(line.toUpperCase())}</text><rect x="64" y="860" width="230" height="64" rx="32" fill="#fff"/><text x="102" y="903" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="${to}">SHOP NOW</text></svg>`,
  );
}

/** A wide banner (16:6). */
export function banner(key: string, headline: string, line: string, from: string, to: string): Media {
  return svgMedia(
    key,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="1600" height="600" fill="url(#g)"/><circle cx="1300" cy="300" r="360" fill="#fff" opacity=".18"/><text x="200" y="270" font-family="Georgia,serif" font-size="120" fill="#123">${esc(headline)}</text><text x="204" y="350" font-family="Arial,sans-serif" font-size="44" letter-spacing="4" fill="#123">${esc(line.toUpperCase())}</text><text x="204" y="460" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#123">SHOP NOW →</text></svg>`,
  );
}

/** A round-ish logo: initials on a colour. */
export function logo(key: string, initials: string, bg: string): Media {
  return svgMedia(
    key,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${bg}"/><text x="100" y="124" text-anchor="middle" font-family="Georgia,serif" font-size="72" font-weight="700" fill="#fff">${esc(initials)}</text></svg>`,
  );
}

/** A plain photo stand-in (shop front, gallery, item). */
export function photo(key: string, label: string, from: string, to: string): Media {
  return svgMedia(
    key,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect x="0" y="420" width="800" height="180" fill="#000" opacity=".15"/><text x="40" y="540" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="#fff">${esc(label)}</text></svg>`,
  );
}
