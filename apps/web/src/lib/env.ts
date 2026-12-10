const isDev = process.env.NODE_ENV !== 'production';

/**
 * Development only: when the app is opened from another device on the network
 * (http://192.168.x.x:3100), "localhost" there is that device, so the browser
 * calls the API on the host the page came from. The API's CORS_ORIGINS must
 * list that origin too.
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
  /** The API as the Next.js server reaches it (SSR). */
  apiInternalUrl:
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100',
  googleMapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || null,
  googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null,
  isDev,
} as const;
