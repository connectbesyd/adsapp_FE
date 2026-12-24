import { CLIENT_ERROR_LIMITS, clientErrorSchema } from '@adsapp/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reportCrash } from './crash';
import { ApiError } from './errors';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const web = { apiUrl: 'https://api.test', app: 'web' as const };
const bodyOf = (call: number) => JSON.parse((fetchMock.mock.calls[call]![1] as RequestInit).body as string) as Record<string, unknown>;

describe('reportCrash', () => {
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  });

  it('sends the error and the path without its query, in a shape the API accepts', async () => {
    await reportCrash(new TypeError('x'.repeat(900)), { ...web, path: `/s/${'a'.repeat(400)}?phone=9876543210` });
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.test/client-errors');
    expect(clientErrorSchema.safeParse(bodyOf(0)).success).toBe(true);
    expect((bodyOf(0).message as string).length).toBe(CLIENT_ERROR_LIMITS.MESSAGE);
    expect(JSON.stringify(bodyOf(0))).not.toContain('9876543210');
  });

  it('the admin panel uses its own path', async () => {
    await reportCrash(new Error('admin'), { ...web, app: 'admin', path: '/shops' });
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.test/admin/client-errors');
  });

  it('sends the same crash once', async () => {
    const error = new Error('again');
    await reportCrash(error, { ...web, path: '/' });
    await reportCrash(error, { ...web, path: '/' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('skips no internet, API errors the API reports itself, and old tabs after a deploy', async () => {
    await reportCrash(new ApiError(0, { code: 'NETWORK' }), { ...web, path: '/' });
    await reportCrash(new ApiError(500, { code: 'INTERNAL' }), { ...web, path: '/' });
    await reportCrash(new Error('Failed to load chunk /_next/static/x.js'), { ...web, path: '/' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('an error with a digest is reported by the server only', async () => {
    const error = Object.assign(new Error('hidden'), { digest: '1234567890' });
    await reportCrash(error, { ...web, path: '/' });
    expect(fetchMock).not.toHaveBeenCalled();
    await reportCrash(error, { ...web, path: '/(customer)/s/[slug]/page', server: true });
    expect(bodyOf(0)).toMatchObject({ digest: '1234567890', server: true, path: '/s/[slug]' });
  });

  it('never throws', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    await expect(reportCrash(new Error('offline page'), { ...web, path: '/' })).resolves.toBeUndefined();
    await expect(reportCrash(undefined, { ...web, path: '/' })).resolves.toBeUndefined();
  });
});
