import { type ClientErrorInput } from '@adsapp/shared';

/** The limits of `clientErrorSchema` (@adsapp/shared), copied so error pages don't load zod. */
const MAX = { path: 200, name: 60, message: 300, digest: 64 };
/** Different crashes one open page may report. */
const MAX_PER_PAGE = 5;
const sent = new Set<string>();

export interface CrashReportOptions {
  /** The API as this side reaches it. */
  apiUrl: string;
  app: 'web' | 'admin';
  /** The page's path or route pattern; a query is cut off. */
  path: string;
  /** Next.js failed while building the page (instrumentation.ts). */
  server?: boolean;
  /** Server only: the web server's key (never in a browser). */
  headers?: Record<string, string>;
}

/** Not a bug in the page: no internet, an old tab after a deploy, or an error the API reports itself. */
function expected(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, message, status } = error as { name?: string; message?: string; status?: number };
  if (name === 'ApiError') return !status || status >= 500 || status === 429;
  return name === 'ChunkLoadError' || /loading (css )?chunk|failed to load chunk|dynamically imported module/i.test(message ?? '');
}

/**
 * Tells the API that a page crashed, so the team sees it in Discord. Never
 * throws. Sends only the kind of error, its message and the path; the API
 * hides ids, names, phones and emails before anything leaves our servers.
 */
export async function reportCrash(error: unknown, options: CrashReportOptions): Promise<void> {
  try {
    const { apiUrl, app, server = false } = options;
    if (expected(error)) return;
    const { digest: rawDigest } = (typeof error === 'object' && error !== null ? error : {}) as { digest?: unknown };
    const digest = typeof rawDigest === 'string' && /^[\w@:;-]+$/.test(rawDigest) ? rawDigest.slice(0, MAX.digest) : undefined;
    // An error with a digest happened on the server, which reports it with the real message.
    if (digest && !server) return;

    let path = options.path.split(/[?#]/)[0] ?? '';
    // Next.js names the file: /(customer)/s/[slug]/page is the page /s/[slug].
    if (server) path = path.replace(/\/\([^)]+\)/g, '').replace(/\/(page|route)$/, '');
    path = (path || '/').slice(0, MAX.path);
    const name = (error instanceof Error ? error.name : 'Error').slice(0, MAX.name);
    const message = (error instanceof Error ? error.message : String(error)).slice(0, MAX.message);
    if (!server) {
      const key = `${path}|${name}|${message}`;
      if (sent.has(key) || sent.size >= MAX_PER_PAGE) return;
      sent.add(key);
    }
    const body: ClientErrorInput = { path, name, message, digest, server };
    await fetch(`${apiUrl}${app === 'admin' ? '/admin' : ''}/client-errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      body: JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      // The person may leave the broken page at once.
      keepalive: !server,
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // Reporting a crash must never cause another one.
  }
}
