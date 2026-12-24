import { earlyScript } from '@/lib/early-request';
import { env } from '@/lib/env';

/** In home's HTML: asks for the first feed page while the app is still loading. Runs on a full page load only. */
export function EarlyFeed() {
  // In development the API's address depends on how the page was opened (env.ts).
  if (env.isDev) return null;
  return <script dangerouslySetInnerHTML={{ __html: earlyScript(env.apiUrl) }} />;
}
