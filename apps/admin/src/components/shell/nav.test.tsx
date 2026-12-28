import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTING_GROUPS } from '@/features/setup/setting-groups';
import { NavList } from './nav';

let path = '/';
vi.mock('next/navigation', () => ({ usePathname: () => path }));
afterEach(cleanup);

const counts = { reports: 0, approvals: 0, tickets: 0 };
const settings = () => screen.getByRole('button', { name: 'Settings' });

describe('admin menu: Settings', () => {
  it('opens and closes a list with one page per group', () => {
    path = '/';
    render(<NavList role="super_admin" counts={counts} />);
    expect(screen.getByRole('link', { name: 'Packages' }).getAttribute('href')).toBe('/plans');
    expect(settings().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Feed ranking' })).toBeNull();

    fireEvent.click(settings());
    const links = within(screen.getByRole('list', { name: 'Settings' })).getAllByRole('link');
    expect(links.map((l) => [l.textContent, l.getAttribute('href')])).toEqual(SETTING_GROUPS.map((g) => [g.title, `/settings/${g.slug}`]));

    fireEvent.click(settings());
    expect(screen.queryByRole('list', { name: 'Settings' })).toBeNull();
  });

  it('is open on a settings page, with that page marked, and opens when you arrive there', () => {
    path = '/plans';
    const { rerender } = render(<NavList role="support" counts={counts} />);
    expect(settings().getAttribute('aria-expanded')).toBe('false');
    path = '/settings/feed';
    rerender(<NavList role="support" counts={counts} />);
    expect(settings().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current')).map((l) => l.textContent)).toEqual(['Feed ranking']);
  });
});
