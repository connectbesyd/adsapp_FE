import { createApiClient } from '@adsapp/api';
import { env } from './env';

/**
 * Two separate sessions, as the API keeps them (PRD §2.3): customers and
 * shop owners share `userApi`; shop staff use `staffApi` with their own
 * cookie, so a staff member can be a customer in the same browser.
 */
export const userApi = createApiClient({
  baseUrl: env.apiUrl,
  kind: 'user',
  contractChecks: env.isDev,
});

export const staffApi = createApiClient({
  baseUrl: env.apiUrl,
  kind: 'staff',
  contractChecks: env.isDev,
});

/** For server components: public endpoints only, never a token. */
export const serverApi = createApiClient({
  baseUrl: env.apiInternalUrl,
  kind: 'user',
  contractChecks: false,
});
