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
  // Opened through a tunnel (ngrok, a name, not an IP): the API is reached on
  // the page's own origin through the dev proxy (src/app/dev-api), so its
  // refresh cookie stays first-party.
  if (!/^[\d.]+$/.test(page)) return `${window.location.origin}${DEV_API_PREFIX}`;
  url.hostname = page;
  return url.toString().replace(/\/$/, '');
}

/** Path of the development API proxy (src/app/dev-api/[...path]/route.ts). */
export const DEV_API_PREFIX = '/dev-api';

/** The local S3 bucket's public URL, served by Next on the app's own origin in development. */
const devMediaUrl = process.env.NEXT_PUBLIC_DEV_MEDIA_URL || 'http://localhost:9000/adsapp-media';
export const DEV_MEDIA_PATH = new URL(devMediaUrl).pathname.replace(/\/$/, '');

/** Public config, inlined at build time. */
export const env = {
  apiUrl: browserUrl(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4001'),
  /** The API as the Next.js server reaches it (SSR). */
  apiInternalUrl:
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001',
  /** Where photos are served from (the CDN), to connect to it early; null = don't. */
  mediaOrigin: process.env.NEXT_PUBLIC_MEDIA_ORIGIN || null,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100',
  googleMapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || null,
  googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null,
  isDev,
  /** Development: photo and upload URLs of the local S3 become paths on this app (next.config rewrites them). */
  rewriteUrl: isDev ? { from: `${devMediaUrl.replace(/\/$/, '')}/`, to: `${DEV_MEDIA_PATH}/` } : null,
} as const;
