import { devApiProxy } from '@adsapp/api';
import { DEV_API_PREFIX } from '@/lib/env';

/**
 * Development only (404 in production): the API on this app's own origin, for
 * opening the app through a tunnel (`pnpm tunnel`). See @adsapp/api dev-proxy.
 */
const handler = devApiProxy({
  target: process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001',
  prefix: DEV_API_PREFIX,
  apiOrigin: process.env.DEV_PROXY_ORIGIN || 'http://localhost:3100',
});

export const dynamic = 'force-dynamic';
export { handler as DELETE, handler as GET, handler as OPTIONS, handler as PATCH, handler as POST, handler as PUT };
