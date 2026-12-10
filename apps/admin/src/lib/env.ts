const isDev = process.env.NODE_ENV !== 'production';

/**
 * Development only: when the panel is opened from another device on the
 * network (http://192.168.x.x:3101), "localhost" there is that device, so the
 * browser calls the API on the host the page came from. The API's
 * CORS_ORIGINS must list that origin too.
 */
function browserUrl(configured: string): string {
  if (!isDev || typeof window === 'undefined') return configured;
  const url = new URL(configured);
  const page = window.location.hostname;
  const local = ['localhost', '127.0.0.1'];
  if (!local.includes(url.hostname) || local.includes(page)) return configured;
  url.hostname = page;
  return url.toString().replace(/\/$/, '');
}

/** Public config, inlined at build time. */
export const env = {
  apiUrl: browserUrl(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4001'),
  /** The customer web app, for "open shop page" links. */
  webUrl: process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3100',
  googleMapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || null,
  isDev,
} as const;
