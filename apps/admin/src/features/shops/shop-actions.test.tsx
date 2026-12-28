import { type AdminRole, type ShopStatus } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ShopActions } from './shop-actions';

// jsdom has no showModal().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});
afterEach(cleanup);

function show(status: ShopStatus, role: AdminRole = 'manager') {
  const onMove = vi.fn().mockResolvedValue(undefined);
  render(<ShopActions role={role} status={status} shopName="City Clinic" onMove={onMove} />);
  return onMove;
}
const buttons = () => screen.queryAllByRole('button').map((b) => b.textContent);

describe('a shop’s buttons (A-04)', () => {
  it('a shop waiting to go live can be approved without a note', async () => {
    const onMove = show('going_live');
    expect(buttons()).toEqual(['Approve', 'Pause', 'Suspend']);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    const dialog = within(screen.getByRole('dialog'));
    dialog.getByText(/goes live now instead of waiting the full hour/);
    fireEvent.click(dialog.getByRole('button', { name: 'Approve shop' }));
    await waitFor(() => expect(onMove).toHaveBeenCalledWith('approve', ''));
  });

  it('only a waiting shop has Approve, and support never does', () => {
    show('live');
    expect(buttons()).toEqual(['Pause', 'Suspend']);
    cleanup();
    show('paused');
    expect(buttons()).toEqual(['Restore']);
    cleanup();
    show('going_live', 'support');
    expect(buttons()).toEqual([]);
  });

  it('pausing still needs a reason', async () => {
    const onMove = show('going_live');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pause shop' }));
    await screen.findByText('Write a reason (at least 3 characters).');
    expect(onMove).not.toHaveBeenCalled();
  });
});
