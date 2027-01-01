import { type ErrorCode } from '@adsapp/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './errors';
import { errorMessage } from './messages';

const say = (code: ErrorCode, details = {}) =>
  errorMessage(new ApiError(409, { code, message: '', details }));
afterEach(() => vi.unstubAllGlobals());

describe('errorMessage in the phone app', () => {
  const messages = () => [
    say('PLAN_LIMIT_REACHED', { resource: 'offers', limit: 5 }),
    say('ITEMS_NEED_ORDERS'),
    say('DELIVERY_ADDON_REQUIRED'),
    say('APPOINTMENTS_UNAVAILABLE', { reason: 'package' }),
  ];

  it('suggests a package on the website', () => {
    for (const m of messages()) expect(m).toMatch(/bigger package|need a package|package that/);
  });

  it('never suggests buying in the app', () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 16) AdsappApp/0.1.0' });
    for (const m of messages()) {
      expect(m).toMatch(/package/);
      expect(m).not.toMatch(/bigger|choose|need a|package that/i);
    }
    expect(say('APP_PURCHASES_OFF')).toBe("This isn't available in the app.");
  });
});

describe('errorMessage at checkout', () => {
  it('tells a payment still being taken apart from a checkout left open', () => {
    expect(say('CHECKOUT_IN_PROGRESS', { processing: true })).toMatch(/still being taken/);
    expect(say('CHECKOUT_IN_PROGRESS')).toMatch(/already open/);
  });
});
