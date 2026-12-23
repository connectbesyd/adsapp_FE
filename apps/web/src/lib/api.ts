import { createApiClient } from '@adsapp/api';
import { takeEarly } from './early-request';
import { env } from './env';

/** Only development loads the response schemas (and zod) for checking. */
const loadSchemas =
  process.env.NODE_ENV === 'production' ? undefined : () => import('@adsapp/shared');

/**
 * Two separate sessions, as the API keeps them (PRD §2.3): customers and
 * shop owners share `userApi`; shop staff use `staffApi` with their own
 * cookie, so a staff member can be a customer in the same browser.
 */
export const userApi = createApiClient({
  baseUrl: env.apiUrl,
  kind: 'user',
  contractChecks: env.isDev,
  loadSchemas,
  takeEarly,
  rewriteUrl: env.rewriteUrl,
});

export const staffApi = createApiClient({
  baseUrl: env.apiUrl,
  kind: 'staff',
  contractChecks: env.isDev,
  loadSchemas,
  rewriteUrl: env.rewriteUrl,
});

/**
 * The web server's key for the API's browse limit (SSR_BROWSE_KEY, a server
 * env var, never NEXT_PUBLIC_): every server-rendered page call comes from
 * this server's one IP, so with the key they count against one platform-wide
 * limit instead of the per-IP one. A constant header keeps Next's fetch cache
 * shared (a per-visitor header would split it).
 */
const ssrKey = typeof window === 'undefined' ? process.env.SSR_BROWSE_KEY : undefined;

/** For server components: public endpoints only, never a token. */
export const serverApi = createApiClient({
  baseUrl: env.apiInternalUrl,
  kind: 'user',
  contractChecks: false,
  rewriteUrl: env.rewriteUrl,
  headers: ssrKey ? { 'x-adsapp-ssr-key': ssrKey } : undefined,
});
