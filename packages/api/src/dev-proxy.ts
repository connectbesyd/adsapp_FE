/**
 * Development only: lets the app be opened through a tunnel (ngrok) on ONE
 * public address. The browser calls `<page origin>/dev-api/*` and this route
 * forwards it to the local API, so the API, its refresh cookie and the page
 * share one origin (ngrok's free domains are separate sites, so a second
 * tunnel for the API would lose the SameSite=Lax cookie on every reload).
 *
 * - Only same-origin browser requests pass; the API then sees `apiOrigin`
 *   (the local app origin it already allows), so its origin guard still holds.
 * - The API's cookie paths (`/auth`, …) move under the prefix, so the browser
 *   sends them back to `/dev-api/auth/…`.
 * - In production it answers 404.
 */
export interface DevProxyOptions {
  /** The local API, e.g. http://localhost:4001. */
  target: string;
  /** The route's own path prefix, e.g. /dev-api. */
  prefix: string;
  /** The origin the API's CORS_ORIGINS / ADMIN_ORIGINS already list, e.g. http://localhost:3100. */
  apiOrigin: string;
}

/** Hop-by-hop headers and ones fetch sets itself. */
const DROP_REQUEST = ['host', 'origin', 'referer', 'connection', 'content-length', 'accept-encoding'];
const DROP_RESPONSE = ['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'set-cookie'];

function hostOf(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

export function devApiProxy({ target, prefix, apiOrigin }: DevProxyOptions) {
  return async function handler(req: Request): Promise<Response> {
    if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });

    const url = new URL(req.url);
    const origin = req.headers.get('origin');
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    // `Origin: null` (sandboxed frames, file://) or junk is not this page.
    const originHost = origin ? hostOf(origin) : null;
    // Browsers mark requests from other sites even when they send no Origin (GET).
    const site = req.headers.get('sec-fetch-site');
    if ((origin && (!host || originHost !== host)) || site === 'cross-site' || site === 'same-site') {
      return Response.json({ code: 'FORBIDDEN', message: 'Cross-origin request refused.' }, { status: 403 });
    }

    const headers = new Headers();
    req.headers.forEach((value, key) => {
      if (!DROP_REQUEST.includes(key.toLowerCase())) headers.set(key, value);
    });
    if (origin) headers.set('origin', apiOrigin);

    const path = url.pathname.slice(prefix.length) || '/';
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    let res: Response;
    try {
      res = await fetch(`${target.replace(/\/$/, '')}${path}${url.search}`, {
        method: req.method,
        headers,
        body: hasBody ? await req.arrayBuffer() : undefined,
        redirect: 'manual',
      });
    } catch {
      return Response.json(
        { code: 'NETWORK', message: `The API at ${target} is not running.` },
        { status: 502 },
      );
    }

    const out = new Headers();
    res.headers.forEach((value, key) => {
      if (!DROP_RESPONSE.includes(key.toLowerCase())) out.set(key, value);
    });
    for (const cookie of res.headers.getSetCookie()) {
      out.append('set-cookie', cookie.replace(/;\s*path=\//i, `; Path=${prefix}/`));
    }
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
  };
}
