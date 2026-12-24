import { reportCrash } from '@adsapp/api/crash';
import { type Instrumentation } from 'next';
import { env } from './lib/env';

/** Errors while Next.js builds a page on the server: the team sees them in Discord. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (env.isDev) return;
  await reportCrash(error, {
    apiUrl: env.apiUrl,
    app: 'admin',
    // The route's pattern (/s/[slug]), never the address someone opened.
    path: context.routePath,
    server: true,
  });
};
