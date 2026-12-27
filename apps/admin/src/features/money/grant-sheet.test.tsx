import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GrantSheet } from './grant-sheet';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/api', () => ({ adminApi: api }));
vi.mock('@/lib/session', () => ({ useAdminSession: () => ({ status: 'authenticated' }) }));

const SHOP_ID = '01a1eb31-a00b-73ac-ac78-e91c2215a320';

// jsdom has no showModal().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
beforeEach(() => {
  api.post.mockReset().mockResolvedValue({});
  api.get.mockReset().mockImplementation((path: string) =>
    Promise.resolve(
      path === '/admin/plans'
        ? { packages: [{ code: 'free', name: 'Free' }, { code: 'basic', name: 'Basic', isActive: true }] }
        : { shops: [{ id: SHOP_ID, name: 'Ravi Fancy Store', planCode: 'free', status: 'live', place: null, signboardPhoto: null }], nextCursor: null, closest: true },
    ),
  );
});
afterEach(cleanup);

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GrantSheet open onClose={vi.fn()} />
    </QueryClientProvider>,
  );
const box = () => screen.getByRole<HTMLInputElement>('combobox', { name: /^Shop/ });
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Give it' }));

describe('Give a package', () => {
  it('sends the shop picked from the suggestions', async () => {
    show();
    await screen.findByRole('option', { name: 'Basic' });
    fireEvent.change(box(), { target: { value: 'ravi fansy' } });
    expect(await screen.findByText('Did you mean')).toBeTruthy();
    fireEvent.click(screen.getByText('Ravi Fancy Store'));
    expect(box().value).toBe('Ravi Fancy Store');
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: 'KYC pending' } });
    send();
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/admin/subscriptions/grant', { shopId: SHOP_ID, package: 'basic', days: 30, reason: 'KYC pending' }));
  });

  it('refuses when the text was changed after picking', async () => {
    show();
    await screen.findByRole('option', { name: 'Basic' });
    fireEvent.change(box(), { target: { value: 'ravi' } });
    fireEvent.click(await screen.findByText('Ravi Fancy Store'));
    fireEvent.change(box(), { target: { value: 'Ravi F' } });
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: 'KYC pending' } });
    send();
    await waitFor(() => expect(screen.getAllByText('Pick a shop from the list.').length).toBeGreaterThan(0));
    expect(api.post).not.toHaveBeenCalled();
  });
});
