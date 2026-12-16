import { afterEach, describe, expect, it, vi } from 'vitest';
import { openHtmlInNewTab, withLockedDownPolicy } from './open-html';

const POLICY_META = /<meta http-equiv="Content-Security-Policy" content="default-src 'none';[^"]*">/;

describe('withLockedDownPolicy', () => {
  it('puts the policy first in <head>, before anything the page holds', () => {
    const out = withLockedDownPolicy('<!doctype html><html><head><meta charset="utf-8"><title>x</title></head><body>hi</body></html>');
    expect(out.indexOf('<head>')).toBeLessThan(out.search(POLICY_META));
    expect(out.search(POLICY_META)).toBeLessThan(out.indexOf('<meta charset'));
    expect(out).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  });

  it('handles a <head> with attributes, and pages without one', () => {
    expect(withLockedDownPolicy('<head lang="en"><title>x</title>')).toMatch(new RegExp(`^<head lang="en">${POLICY_META.source}`));
    expect(withLockedDownPolicy('<!DOCTYPE html><p>x</p>')).toMatch(new RegExp(`^<!DOCTYPE html>${POLICY_META.source}<p>`));
    expect(withLockedDownPolicy('<p>x</p>')).toMatch(new RegExp(`^${POLICY_META.source}<p>`));
  });
});

describe('openHtmlInNewTab', () => {
  afterEach(() => vi.restoreAllMocks());

  it('closes the blank tab when the download fails', async () => {
    const win = { close: vi.fn(), opener: {} as unknown, location: { href: '' } };
    vi.spyOn(window, 'open').mockReturnValue(win as unknown as Window);
    await expect(openHtmlInNewTab(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
    expect(win.close).toHaveBeenCalled();
    expect(win.opener).toBeNull();
  });
});
