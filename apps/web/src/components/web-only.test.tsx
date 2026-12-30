import { phoneAppScript } from '@adsapp/api';
import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PackagesLink, WebOnly } from './web-only';

const agent = (extra: string) =>
  vi
    .spyOn(navigator, 'userAgent', 'get')
    .mockReturnValue(`Mozilla/5.0 (Linux; Android 16)${extra}`);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.phoneApp;
});

const page = (
  <>
    <WebOnly>₹499 a month</WebOnly>
    <PackagesLink>See packages</PackagesLink>
  </>
);

describe('buying in the phone app', () => {
  it('shows prices and the packages link on the website', () => {
    agent(' Chrome/140');
    render(page);
    expect(screen.getByText('₹499 a month')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See packages' }).getAttribute('href')).toBe(
      '/shop/billing',
    );
  });

  it('shows neither in the app', () => {
    agent(' AdsappApp/0.1.0');
    const { container } = render(page);
    expect(container.textContent).toBe('');
  });

  it('marks the page before the first paint, so CSS can hide what the server rendered', () => {
    expect(renderToString(page)).toContain('class="web-only');
    const run = () => new Function(phoneAppScript)() as void;
    agent(' Chrome/140');
    run();
    expect(document.documentElement.dataset.phoneApp).toBeUndefined();
    agent(' AdsappApp/0.1.0');
    run();
    expect(document.documentElement.dataset.phoneApp).toBe('');
  });
});
