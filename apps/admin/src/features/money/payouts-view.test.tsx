import { type AdminPayout } from '@adsapp/shared';
import { todayIso } from '@adsapp/ui';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { type DueCreator } from './payout-sheet';
import { PayoutsView } from './payouts-view';

// jsdom has no showModal().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

const CREATOR = '019b0000-0000-7000-8000-000000000001';
const due: DueCreator = { creator: { id: CREATOR, name: 'Meera', channelHandle: '@meera', status: 'active' }, earned: 80_000, paid: 29_950, due: 50_050, pending: 10_000, lastPaidOn: null };
const paid: AdminPayout = { id: 'p1', creator: { id: CREATOR, name: 'Meera' }, amount: 29_950, paidOn: '2026-12-01', reference: 'UTR0001', note: null, recordedBy: { id: 'sa', name: 'Owner' }, createdAt: '2026-12-01T06:00:00.000Z', cancelled: null };
const search = { text: '', onText: vi.fn(), q: '', searching: false, closest: false };
const ready = { search, state: 'ready' as const, hasMore: false, loadingMore: false, onLoadMore: vi.fn(), onRetry: vi.fn() };

function show(role: 'super_admin' | 'manager', payouts = [paid]) {
  const onRecord = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn().mockResolvedValue(undefined);
  render(<PayoutsView role={role} due={{ items: [due], ...ready }} totals={{ creators: 1, totalDue: 50_050 }} payouts={{ items: payouts, ...ready }} onRecord={onRecord} onCancel={onCancel} />);
  return { onRecord, onCancel };
}

describe('creator payouts', () => {
  it('fills in what is due and sends it in paise', async () => {
    const { onRecord } = show('super_admin');
    fireEvent.click(screen.getByRole('button', { name: 'Write down payment' }));
    expect(screen.getByLabelText<HTMLInputElement>(/Amount sent/).value).toBe('500.5');
    fireEvent.change(screen.getByLabelText(/Bank reference/), { target: { value: 'UTR123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Write it down' }));
    await waitFor(() => expect(onRecord).toHaveBeenCalledWith({ creatorId: CREATOR, amount: 50_050, paidOn: todayIso(), reference: 'UTR123456', note: '' }));
  });

  it('asks for the amount and the bank reference', async () => {
    const { onRecord } = show('super_admin');
    fireEvent.click(screen.getByRole('button', { name: 'Write down payment' }));
    fireEvent.change(screen.getByLabelText(/Amount sent/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Write it down' }));
    await screen.findByText('Enter the amount you sent');
    screen.getByText('Enter the bank reference (UTR)');
    expect(onRecord).not.toHaveBeenCalled();
  });

  it('cancels a wrong entry only with a reason', async () => {
    const { onCancel } = show('super_admin');
    fireEvent.click(screen.getByRole('button', { name: 'Wrong entry' }));
    const dialog = screen.getByRole('dialog', { name: /Cancel ₹299.50 to Meera/ });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel this entry' }));
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Typed twice' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel this entry' }));
    await waitFor(() => expect(onCancel).toHaveBeenCalledWith('p1', 'Typed twice'));
  });

  it('one box searches both lists; the total stays that of all creators', () => {
    const onText = vi.fn();
    const found = { ...search, onText, text: 'mera', q: 'mera' };
    render(
      <PayoutsView
        role="manager"
        due={{ items: [], ...ready, search: found }}
        totals={{ creators: 4, totalDue: 90_000 }}
        payouts={{ items: [paid], ...ready, search: { ...found, closest: true } }}
        onRecord={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    screen.getByText('₹900');
    screen.getByText('Nothing found for “mera”');
    expect(screen.getAllByText(/Showing the closest names/)).toHaveLength(1);
    fireEvent.focus(screen.getByRole('combobox', { name: 'Search creators and payments' }));
    fireEvent.click(screen.getByRole('option', { name: 'Meera' }));
    expect(onText).toHaveBeenCalledWith('Meera');
  });

  it('managers only look, and a cancelled entry stays with its reason', () => {
    show('manager', [{ ...paid, cancelled: { at: '2026-12-02T06:00:00.000Z', by: { id: 'sa', name: 'Owner' }, reason: 'Typed twice' } }]);
    expect(screen.queryByRole('button', { name: /Write down payment|Wrong entry/ })).toBeNull();
    screen.getByText('Cancelled: Typed twice');
  });
});
