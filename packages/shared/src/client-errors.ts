import { z } from 'zod';

/** Longest texts a page-crash report may have; the apps cut theirs to fit. */
export const CLIENT_ERROR_LIMITS = { PATH: 200, NAME: 60, MESSAGE: 300, DIGEST: 64 } as const;

/**
 * A crashed page, sent by the web app and the admin panel to
 * `POST /client-errors` / `POST /admin/client-errors`. Never put personal data
 * in it: the path goes without its query, and the API hides ids and names.
 */
export const clientErrorSchema = z.object({
  path: z.string().max(CLIENT_ERROR_LIMITS.PATH),
  name: z.string().max(CLIENT_ERROR_LIMITS.NAME),
  message: z.string().max(CLIENT_ERROR_LIMITS.MESSAGE),
  /** Next.js's code for an error on the server; the person sees it too. */
  digest: z
    .string()
    .max(CLIENT_ERROR_LIMITS.DIGEST)
    .regex(/^[\w@:;-]+$/)
    .optional(),
  /** Next.js failed while building the page, not the browser. */
  server: z.boolean().default(false),
});
export type ClientErrorInput = z.input<typeof clientErrorSchema>;
