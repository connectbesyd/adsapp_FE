import { reportCrash } from '@adsapp/api/crash';
import { type Instrumentation } from 'next';
import { env } from './lib/env';

/** Errors while Next.js builds a page on the server: the team sees them in Discord. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (env.isDev) return;
  // With the web server's key, its reports don't count against one address's limit.
  const ssrKey = process.env.SSR_BROWSE_KEY;
  await reportCrash(error, {
    apiUrl: env.apiInternalUrl,
    app: 'web',
    // The route's pattern (/s/[slug]), never the address someone opened.
    path: context.routePath,
    server: true,
    headers: ssrKey ? { 'x-adsapp-ssr-key': ssrKey } : undefined,
  });
};
