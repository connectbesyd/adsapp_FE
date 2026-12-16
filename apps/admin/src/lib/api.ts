import { createApiClient } from '@adsapp/api';
import { env } from './env';

/** Admin session: its own cookie (adsapp_admin_rt) and refresh route (PRD §2.3). */
export const adminApi = createApiClient({
  baseUrl: env.apiUrl,
  kind: 'admin',
  contractChecks: env.isDev,
  rewriteUrl: env.rewriteUrl,
});
