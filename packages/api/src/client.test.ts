import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildUrl, createApiClient } from './client';
import { ApiError } from './errors';
import { errorMessage } from './messages';
import { safeNextPath } from './redirect';

const user = { id: 'u1', role: 'user' as const, name: 'Asha', phone: null, email: null };
const auth = (token: string) => ({ accessToken: token, expiresIn: 900, user, isNewUser: false });

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('buildUrl', () => {
  it('skips empty values and keeps the base path', () => {
    expect(
      buildUrl('http://api.test/v1', '/browse/feed', { lat: 10, q: '', openNow: true, x: undefined }),
    ).toBe('http://api.test/v1/browse/feed?lat=10&openNow=true');
  });
});

describe('createApiClient', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('refreshes once on TOKEN_EXPIRED and retries every waiting request', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('old'));
    let refreshes = 0;
    fetchMock.mockImplementation((input, init) => {
      const url = String(input);
      const token = (init?.headers as Record<string, string>).Authorization;
      if (url.endsWith('/auth/refresh')) {
        refreshes++;
        return Promise.resolve(json(200, auth('new')));
      }
      if (token === 'Bearer old') {
        return Promise.resolve(json(401, { code: 'TOKEN_EXPIRED', message: 'expired' }));
      }
      return Promise.resolve(json(200, { ok: url }));
    });

    const [a, b] = await Promise.all([api.get('/me/profile'), api.get('/me/coupons')]);
    expect(refreshes).toBe(1);
    expect(a).toEqual({ ok: 'http://api.test/me/profile' });
    expect(b).toEqual({ ok: 'http://api.test/me/coupons' });
    expect(api.session.get().status).toBe('authenticated');
  });

  it('logs out locally when the refresh cookie is gone', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('old'));
    fetchMock.mockImplementation((input) =>
      Promise.resolve(
        String(input).endsWith('/auth/refresh')
          ? json(401, { code: 'SESSION_EXPIRED', message: 'gone' })
          : json(401, { code: 'TOKEN_EXPIRED', message: 'expired' }),
      ),
    );
    await expect(api.get('/me/profile')).rejects.toMatchObject({ code: 'TOKEN_EXPIRED' });
    expect(api.session.get()).toEqual({ status: 'anonymous', user: null });
  });

  it('runs beforeLogout hooks with the session still valid, and logs out even if one fails', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('tok'));
    const calls: string[] = [];
    fetchMock.mockImplementation((input, init) => {
      calls.push(`${String(input)} ${(init?.headers as Record<string, string>).Authorization}`);
      return Promise.resolve(json(200, {}));
    });
    api.session.beforeLogout(() => api.post('/notifications/push-tokens/remove', { token: 'x' }));
    api.session.beforeLogout(() => Promise.reject(new Error('offline')));
    const stop = api.session.beforeLogout(() => api.post('/never', {}));
    stop();

    await api.session.logout();
    expect(calls).toEqual([
      'http://api.test/notifications/push-tokens/remove Bearer tok',
      'http://api.test/auth/logout Bearer tok',
    ]);
    expect(api.session.get()).toEqual({ status: 'anonymous', user: null });
  });

  it('exposes the server validation issues for the form', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    fetchMock.mockResolvedValue(
      json(400, {
        code: 'VALIDATION_FAILED',
        message: 'Some fields are invalid',
        details: { issues: [{ path: 'pincode', message: 'Enter a 6-digit PIN code' }] },
      }),
    );
    const error = await api.post('/me/locations', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).issues).toEqual([
      { path: 'pincode', message: 'Enter a 6-digit PIN code' },
    ]);
  });

  it('turns a network failure into a NETWORK error', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await api.get('/browse/feed').catch((e: unknown) => e);
    expect((error as ApiError).code).toBe('NETWORK');
    expect(errorMessage(error)).toMatch(/connection/);
  });
});

describe('errorMessage', () => {
  it('uses the details the server sends', () => {
    expect(
      errorMessage(
        new ApiError(403, {
          code: 'PLAN_LIMIT_REACHED',
          message: 'x',
          details: { resource: 'offer', limit: 20, plan: 'basic' },
        }),
      ),
    ).toBe('Your package allows 20 live offers. Choose a bigger package to add more.');
    expect(
      errorMessage(
        new ApiError(400, { code: 'OTP_INVALID', message: 'x', details: { attemptsLeft: 1 } }),
      ),
    ).toBe('Wrong code. 1 try left.');
  });

  it("falls back to the server's message for codes without copy", () => {
    expect(errorMessage(new ApiError(400, { code: 'SOME_NEW_CODE' as 'BAD_REQUEST', message: 'Bad thing' }))).toBe(
      'Bad thing',
    );
  });
});

describe('request paths', () => {
  it('refuses paths that leave the API or climb out of their route', () => {
    for (const path of [
      'https://evil.example/x',
      '//evil.example/x',
      '/\\evil.example',
      '/shop/orders/../../me/delete',
      '/shop/orders/%2e%2e/%2E%2E/me',
      '/shop/orders/./x',
      '/shop/orders/a\tb',
    ]) {
      expect(() => buildUrl('http://api.test', path), path).toThrow(ApiError);
    }
  });

  it('keeps ordinary paths, dots inside segments and dots in the query', () => {
    expect(buildUrl('http://api.test', '/shops/a.b/items', { q: '..' })).toBe(
      'http://api.test/shops/a.b/items?q=..',
    );
  });
});

describe('session safety', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('does not send the token to a crafted path', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('t'));
    await expect(api.get(`/shop/orders/${'../../me'}`)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the session when the refresh route has a server error', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('old'));
    fetchMock.mockImplementation((input) =>
      Promise.resolve(
        String(input).endsWith('/auth/refresh')
          ? json(503, { code: 'INTERNAL', message: 'down' })
          : json(401, { code: 'TOKEN_EXPIRED', message: 'expired' }),
      ),
    );
    await expect(api.get('/me/profile')).rejects.toMatchObject({ code: 'TOKEN_EXPIRED' });
    expect(api.session.get().status).toBe('authenticated');
  });

  it('retries with a token another request just got, without a second refresh', async () => {
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('old'));
    let refreshes = 0;
    let releaseSlow: () => void = () => {};
    fetchMock.mockImplementation((input, init) => {
      const url = String(input);
      const token = (init?.headers as Record<string, string>).Authorization;
      if (url.endsWith('/auth/refresh')) {
        refreshes++;
        return Promise.resolve(json(200, auth('new')));
      }
      if (token === 'Bearer new') return Promise.resolve(json(200, { ok: url }));
      // The slow request answers TOKEN_EXPIRED only after the fast one has refreshed.
      if (url.endsWith('/slow')) {
        return new Promise((resolve) => {
          releaseSlow = () => resolve(json(401, { code: 'TOKEN_EXPIRED', message: 'expired' }));
        });
      }
      return Promise.resolve(json(401, { code: 'TOKEN_EXPIRED', message: 'expired' }));
    });
    const slow = api.get('/slow');
    await api.get('/fast');
    releaseSlow();
    await expect(slow).resolves.toEqual({ ok: 'http://api.test/slow' });
    expect(refreshes).toBe(1);
  });

  it('logs out when another tab logs out', () => {
    const store = new Map<string, string>();
    const handlers: ((e: { key: string | null }) => void)[] = [];
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
      addEventListener: (type: string, h: (e: { key: string | null }) => void) => {
        if (type === 'storage') handlers.push(h);
      },
    });
    const api = createApiClient({ baseUrl: 'http://api.test', kind: 'user' });
    api.session.set(auth('t'));
    // An unrelated key changes: nothing happens.
    handlers.forEach((h) => h({ key: 'other' }));
    expect(api.session.get().status).toBe('authenticated');
    // The other tab's logout removes the shared hint.
    store.delete('adsapp.session.user');
    handlers.forEach((h) => h({ key: 'adsapp.session.user' }));
    expect(api.session.get()).toEqual({ status: 'anonymous', user: null });
  });
});

describe('safeNextPath', () => {
  it('keeps paths on this site', () => {
    expect(safeNextPath('/moderation?tab=open#x')).toBe('/moderation?tab=open#x');
    expect(safeNextPath('/shops/a', '/home')).toBe('/shops/a');
  });

  it('refuses other sites and odd input', () => {
    for (const next of [
      null,
      '',
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      '/\t/evil.example',
      'javascript:alert(1)',
      'moderation',
    ]) {
      expect(safeNextPath(next, '/home'), String(next)).toBe('/home');
    }
  });
});
