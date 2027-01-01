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
vi.mock('@/queries/community', () => ({ useIsCreator: () => false }));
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

describe('the card above the side menu on laptops', () => {
  afterEach(cleanup);

  const show = (path: string, query = '') => {
    Object.assign(at, { path, query });
    render(<SideNav counts={{ deals: 0, unread: 0 }} />);
    const links = screen.getAllByRole('link');
    return {
      blue: links.filter((a) => / bg-primary /.test(` ${a.className} `)).map((a) => a.getAttribute('href')),
      current: links.filter((a) => a.getAttribute('aria-current')).map((a) => a.getAttribute('href')),
    };
  };

  it.each([
    ['/business', '', '/business'],
    ['/events/new', '', '/events/new'],
    ['/shops', 'appointments=true', '/shops?appointments=true'],
    ['/shops', 'appointments=true&openNow=true', '/shops?appointments=true'],
    ['/s/city-clinic/book', '', '/shops?appointments=true'],
    ['/s/city-clinic/book/q1', '', '/shops?appointments=true'],
    ['/shops', 'delivery=true', '/shops?delivery=true'],
    ['/creator', '', '/creator'],
  ])('on %s?%s the blue row is %s, and nothing else is selected', (path, query, href) => {
    expect(show(path, query)).toEqual({ blue: [href], current: [href] });
  });

  it('on any other page the first row is blue and the menu below has the selection', () => {
    expect(show('/')).toEqual({ blue: ['/business'], current: ['/'] });
    cleanup();
    expect(show('/shops')).toEqual({ blue: ['/business'], current: ['/shops'] });
    cleanup();
    expect(show('/s/city-clinic')).toEqual({ blue: ['/business'], current: [] });
  });
});
