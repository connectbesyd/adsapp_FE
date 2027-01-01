import { type AuthResult, type AuthUser } from '@adsapp/shared';
import type * as Shared from '@adsapp/shared';
import { ApiError, toApiError } from './errors';

/**
 * Typed fetch client for the Adsapp API (PRD §2.3).
 *
 * - The access token lives in memory only; the refresh token is the API's
 *   httpOnly cookie, sent with `credentials: 'include'`.
 * - On TOKEN_EXPIRED the client refreshes once (shared by every request that
 *   expired at the same moment) and retries.
 * - In development every response with a `schema` is checked against the
 *   @adsapp/shared zod schema so contract drift shows up in the console.
 */

/** Separate sessions the API keeps: each has its own cookie and refresh route. */
export type SessionKind = 'user' | 'staff' | 'admin';

const REFRESH_PATHS: Record<SessionKind, { refresh: string; logout: string }> = {
  user: { refresh: '/auth/refresh', logout: '/auth/logout' },
  staff: { refresh: '/auth/staff/refresh', logout: '/auth/staff/logout' },
  admin: { refresh: '/auth/admin/refresh', logout: '/auth/admin/logout' },
};

/** Only a hint that a refresh cookie may exist (not secret): guests skip the boot refresh. */
const HINT_KEY = (kind: SessionKind) => `adsapp.session.${kind}`;

export type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions<T> {
  query?: Query;
  body?: unknown;
  /**
   * Response schema from @adsapp/shared, checked in development: its name
   * ('feedPageSchema', or 'categorySchema[]' for a bare array of them), so the
   * schemas and zod stay out of the production app. The schema itself also works.
   */
  schema?: ResponseSchema<T> | SchemaName | `${SchemaName}[]`;
  /** false = never send the token (public SSR fetches). */
  auth?: boolean;
  signal?: AbortSignal;
  /** Extra fetch options, e.g. `{ next: { revalidate: 60 } }` in server components. */
  init?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };
}

/** Every `…Schema` export of @adsapp/shared. */
export type SchemaName = Extract<keyof typeof Shared, `${string}Schema`>;

export interface ResponseSchema<T> {
  safeParse(data: unknown): { success: boolean; error?: { issues: unknown[] } };
  /** Phantom: ties the schema to the response type. */
  readonly _output?: T;
}

export interface SessionState {
  status: 'unknown' | 'anonymous' | 'authenticated';
  user: AuthUser | null;
}

export interface ApiClientConfig {
  baseUrl: string;
  kind: SessionKind;
  /** Validate responses against their schemas and warn on mismatch. */
  contractChecks?: boolean;
  /** Development: loads @adsapp/shared, to check responses whose schema is given by name. */
  loadSchemas?: () => Promise<Partial<Record<string, unknown>>>;
  /**
   * Development only: replace a URL prefix in every response, e.g. the local
   * S3 (`http://localhost:9000/adsapp-media/`) with the app's own proxied path
   * (`/adsapp-media/`), so photos and uploads also work through a tunnel or
   * from a phone.
   */
  rewriteUrl?: { from: string; to: string } | null;
  /**
   * Extra headers on every request. Server-side only (the web app's SSR key);
   * never put a secret here in a client that runs in the browser.
   */
  headers?: Record<string, string>;
  /** An answer the page already asked for before the app loaded; used for GETs without a token. */
  takeEarly?: (url: string) => Promise<Response> | undefined;
}

export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * A request path must stay on the API: no other host (`https://…`, `//…`),
 * no backslashes (URL parsers read them as `/`) and no `.`/`..` segments,
 * plain or %-encoded. Paths are built from ids in the page URL
 * (`/shop/orders/${id}`), so a crafted link could otherwise point a request,
 * with the user's token, at a different endpoint (client-side path traversal).
 */
function isSafePath(path: string): boolean {
  if (/^[a-z][a-z\d+.-]*:/i.test(path) || path.startsWith('//') || path.includes('\\')) return false;
  if (/[\u0000-\u001f\u007f]/.test(path)) return false;
  const pathname = path.split(/[?#]/, 1)[0] ?? '';
  return pathname.split('/').every((s) => !/^(\.|%2e){1,2}$/i.test(s));
}

export function buildUrl(baseUrl: string, path: string, query?: Query): string {
  if (!isSafePath(path)) {
    throw new ApiError(400, { code: 'BAD_REQUEST', message: "That link isn't valid." });
  }
  const url = new URL(path.replace(/^\//, ''), baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue;
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

export function createApiClient(config: ApiClientConfig) {
  const { baseUrl, kind } = config;
  let accessToken: string | null = null;
  let state: SessionState = { status: 'unknown', user: null };
  let refreshing: Promise<boolean> | null = null;
  const listeners = new Set<() => void>();
  const beforeLogoutHooks = new Set<() => Promise<unknown>>();

  const storage = typeof window !== 'undefined' ? window.localStorage : null;

  function emit(next: SessionState) {
    state = next;
    listeners.forEach((l) => l());
  }

  function setSession(result: AuthResult) {
    accessToken = result.accessToken;
    storage?.setItem(HINT_KEY(kind), '1');
    emit({ status: 'authenticated', user: result.user });
  }

  function clearSession() {
    accessToken = null;
    storage?.removeItem(HINT_KEY(kind));
    emit({ status: 'anonymous', user: null });
  }

  // Logging out in one tab logs out the others: the access token lives in
  // each tab's memory, so without this they would keep working with it until
  // it expires. The hint key is removed by clearSession in the other tab.
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (e) => {
      if (e.key !== null && e.key !== HINT_KEY(kind)) return;
      if (state.status !== 'authenticated' || storage?.getItem(HINT_KEY(kind))) return;
      accessToken = null;
      emit({ status: 'anonymous', user: null });
    });
  }

  /** Update the cached user after a profile change. */
  function updateUser(patch: Partial<AuthUser>) {
    if (state.user) emit({ ...state, user: { ...state.user, ...patch } });
  }

  async function rawFetch(method: string, path: string, opts: RequestOptions<unknown>) {
    const headers: Record<string, string> = { ...config.headers, Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const url = buildUrl(baseUrl, path, opts.query);
    if (method === 'GET' && !headers.Authorization) {
      const early = await config.takeEarly?.(url)?.catch(() => undefined);
      if (early) return early;
    }
    try {
      return await fetch(url, {
        method,
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        credentials: 'include',
        signal: opts.signal,
        ...opts.init,
      });
    } catch (cause) {
      if ((cause as Error)?.name === 'AbortError') throw cause;
      throw new ApiError(0, {
        code: 'NETWORK',
        message: "Can't reach Adsapp. Check your connection and try again.",
      });
    }
  }

  async function readBody(res: Response): Promise<unknown> {
    if (res.status === 204) return undefined;
    const raw = await res.text();
    if (!raw) return undefined;
    const text = config.rewriteUrl ? raw.replaceAll(config.rewriteUrl.from, config.rewriteUrl.to) : raw;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }

  /** One refresh at a time; every caller waits for the same answer. */
  function refresh(): Promise<boolean> {
    refreshing ??= (async () => {
      try {
        const res = await rawFetch('POST', REFRESH_PATHS[kind].refresh, { auth: false });
        const body = await readBody(res);
        // A server hiccup (5xx, rate limit) says nothing about the cookie:
        // keep the session (and the other tabs' sessions) and fail this call.
        if (res.status >= 500 || res.status === 429) return false;
        if (!res.ok) {
          clearSession();
          return false;
        }
        setSession(body as AuthResult);
        return true;
      } catch {
        // Network down: keep the session state; the request that needed it fails.
        return false;
      } finally {
        refreshing = null;
      }
    })();
    return refreshing;
  }

  /** Development only: warns when a response doesn't match its schema. */
  async function checkContract(call: string, schema: ResponseSchema<unknown> | string, body: unknown) {
    const warn = (issues: unknown) => console.warn(`[api] ${call}: response doesn't match its schema`, issues);
    let check = schema;
    let rows = [body];
    if (typeof check === 'string') {
      const name = check.replace(/\[\]$/, '');
      if (name !== check) {
        if (!Array.isArray(body)) return warn(['expected an array']);
        rows = body;
      }
      const found = (await config.loadSchemas?.())?.[name] as ResponseSchema<unknown> | undefined;
      if (!found) return;
      check = found;
    }
    for (const row of rows) {
      const parsed = check.safeParse(row);
      if (!parsed.success) return warn(parsed.error?.issues);
    }
  }

  async function request<T>(method: string, path: string, opts: RequestOptions<T> = {}): Promise<T> {
    const sentToken = accessToken;
    let res = await rawFetch(method, path, opts);
    let body = await readBody(res);

    if (!res.ok && (body as { code?: string } | undefined)?.code === 'TOKEN_EXPIRED') {
      // Another request already got a new token while this one was out: use
      // it instead of rotating the refresh cookie a second time.
      const fresh = accessToken !== null && accessToken !== sentToken;
      if (fresh || (await refresh())) {
        res = await rawFetch(method, path, opts);
        body = await readBody(res);
      }
    }

    if (!res.ok) {
      const error = toApiError(res.status, body);
      if (error.code === 'SESSION_EXPIRED' || (error.code === 'UNAUTHORIZED' && accessToken)) {
        clearSession();
      }
      throw error;
    }

    if (opts.schema && config.contractChecks) void checkContract(`${method} ${path}`, opts.schema, body);
    return body as T;
  }

  return {
    kind,
    request,
    get: <T>(path: string, opts?: RequestOptions<T>) => request<T>('GET', path, opts),
    post: <T>(path: string, body?: unknown, opts?: RequestOptions<T>) =>
      request<T>('POST', path, { ...opts, body: body ?? {} }),
    put: <T>(path: string, body: unknown, opts?: RequestOptions<T>) =>
      request<T>('PUT', path, { ...opts, body }),
    patch: <T>(path: string, body: unknown, opts?: RequestOptions<T>) =>
      request<T>('PATCH', path, { ...opts, body }),
    delete: <T>(path: string, opts?: RequestOptions<T>) => request<T>('DELETE', path, opts),

    session: {
      get: () => state,
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      /** Call after any login endpoint answers with an AuthResult. */
      set: setSession,
      updateUser,
      /** On app start: get an access token if a refresh cookie may exist. */
      async restore(): Promise<void> {
        if (state.status !== 'unknown') return;
        if (!storage?.getItem(HINT_KEY(kind))) {
          emit({ status: 'anonymous', user: null });
          return;
        }
        const ok = await refresh();
        if (!ok && state.status === 'unknown') emit({ status: 'anonymous', user: null });
      },
      /**
       * Runs just before an explicit logout, while the session can still call
       * the API (the phone app drops its push token). Failures don't stop it.
       */
      beforeLogout(hook: () => Promise<unknown>) {
        beforeLogoutHooks.add(hook);
        return () => beforeLogoutHooks.delete(hook);
      },
      async logout(): Promise<void> {
        await Promise.allSettled([...beforeLogoutHooks].map(async (hook) => hook()));
        try {
          await rawFetch('POST', REFRESH_PATHS[kind].logout, { auth: true, body: {} });
        } finally {
          clearSession();
        }
      },
      /** Forget the session locally (e.g. after deleting the account). */
      clear: clearSession,
    },
  };
}
