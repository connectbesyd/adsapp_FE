import { reportCrash } from '@adsapp/api/crash';
import { env } from './env';

/** An error page is showing: tells the team in Discord (through the API). Not in development. */
export function reportPageCrash(error: unknown): void {
  if (env.isDev) return;
  void reportCrash(error, { apiUrl: env.apiUrl, app: 'admin', path: window.location.pathname });
}
