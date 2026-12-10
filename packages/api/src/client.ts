import { type AuthResult, type AuthUser } from '@adsapp/shared';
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
   * Response schema from @adsapp/shared, checked in development. Typed
   * structurally: the shared schemas come from the backend's own zod copy.
   */
  schema?: ResponseSchema<T>;
  /** false = never send the token (public SSR fetches). */
  auth?: boolean;
  signal?: AbortSignal;
  /** Extra fetch options, e.g. `{ next: { revalidate: 60 } }` in server components. */
  init?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };
}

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
}

export type ApiClient = ReturnType<typeof createApiClient>;

export function buildUrl(baseUrl: string, path: string, query?: Query): string {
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

  /** Update the cached user after a profile change. */
  function updateUser(patch: Partial<AuthUser>) {
    if (state.user) emit({ ...state, user: { ...state.user, ...patch } });
  }

  async function rawFetch(method: string, path: string, opts: RequestOptions<unknown>) {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
    try {
      return await fetch(buildUrl(baseUrl, path, opts.query), {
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
    const text = await res.text();
    if (!text) return undefined;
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

  async function request<T>(method: string, path: string, opts: RequestOptions<T> = {}): Promise<T> {
    let res = await rawFetch(method, path, opts);
    let body = await readBody(res);

    if (!res.ok && (body as { code?: string } | undefined)?.code === 'TOKEN_EXPIRED') {
      if (await refresh()) {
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

    if (opts.schema && config.contractChecks) {
      const parsed = opts.schema.safeParse(body);
      if (!parsed.success) {
        console.warn(`[api] ${method} ${path}: response doesn't match its schema`, parsed.error?.issues);
      }
    }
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
      async logout(): Promise<void> {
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
