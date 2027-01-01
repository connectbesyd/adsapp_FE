import { beforeEach, describe, expect, it, vi } from 'vitest';

/** A page load: the module starts empty; `type` is how the browser got here. */
async function load(type: 'navigate' | 'reload' = 'navigate') {
  vi.resetModules();
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type }] as unknown as PerformanceEntryList);
  return import('./nav-history');
}

describe('Back inside the app', () => {
  beforeEach(() => sessionStorage.clear());

  it('knows an earlier page, and forgets it after going back', async () => {
    const h = await load();
    h.trackPage('/');
    expect(h.canGoBackInApp()).toBe(false);
    h.trackPage('/s/a/book');
    expect(h.canGoBackInApp()).toBe(true);
    h.trackPage('/');
    expect(h.canGoBackInApp()).toBe(false);
  });

  it('a page that takes the place of another is not one to go back to', async () => {
    const h = await load();
    // A booking page opened from a link; Back goes up to the tiles, then to Home: no loop.
    h.trackPage('/s/a/book/q1');
    for (const up of ['/s/a/book', '/']) {
      h.replacesPage();
      h.trackPage(up);
      expect(h.canGoBackInApp()).toBe(false);
    }
  });

  it('from one doctor to the next: Back is still the tiles, once', async () => {
    const h = await load();
    h.trackPage('/s/a/book');
    h.trackPage('/s/a/book/q1');
    h.replacesPage();
    h.trackPage('/s/a/book/q2');
    h.trackPage('/s/a/book');
    expect(h.canGoBackInApp()).toBe(false);
  });

  it('keeps the earlier pages over a refresh, not when the page is opened anew', async () => {
    let h = await load();
    h.trackPage('/');
    h.trackPage('/s/a/book');
    h = await load('reload');
    h.trackPage('/s/a/book');
    expect(h.canGoBackInApp()).toBe(true);
    h = await load('navigate');
    h.trackPage('/s/a/book');
    expect(h.canGoBackInApp()).toBe(false);
  });
});
