import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SideNav } from './side-nav';

const at = vi.hoisted(() => ({ path: '/', query: '' }));

vi.mock('next/navigation', () => ({
  usePathname: () => at.path,
  useSearchParams: () => new URLSearchParams(at.query),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/lib/session', () => ({ useUserSession: () => ({ status: 'anonymous' }) }));
vi.mock('@/features/auth/login-gate', () => ({
  useLoginGate: () => ({ requireLogin: vi.fn(), openLogin: vi.fn() }),
}));

/** The names of the rows shown as selected. */
const selected = () =>
  screen
    .getAllByRole('link')
    .filter((a) => a.getAttribute('aria-current') === 'page')
    .map((a) => a.getAttribute('title'));

function open(path: string, query = '') {
  Object.assign(at, { path, query });
  render(<SideNav counts={{ deals: 0, unread: 0 }} compact />);
}

describe('the side menu', () => {
  afterEach(cleanup);

  it.each([
    ['/', '', 'Home'],
    ['/', 'type=coupons', 'Scratch cards'],
    ['/', 'type=offers', 'Special offers'],
    // Other filters are still Home, and don't take the selection off a row.
    ['/', 'openNow=true', 'Home'],
    ['/', 'type=coupons&sort=newest', 'Scratch cards'],
    ['/shops', '', 'Explore shops'],
    ['/events/123', '', 'Events'],
  ])('on %s?%s selects only %s', (path, query, name) => {
    open(path, query);
    expect(selected()).toEqual([name]);
  });
});
