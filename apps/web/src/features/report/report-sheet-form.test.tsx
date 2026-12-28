import { ApiError } from '@adsapp/api';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ReportSheet } from './report-sheet-form';

// jsdom has no <dialog> methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

const id = '01a29d9d-c7eb-734e-a7ae-8fe22f5dac04';
function sheet(onSubmit = vi.fn().mockResolvedValue('Thanks, our team will check.')) {
  render(<ReportSheet open onClose={vi.fn()} target={{ type: 'offer', id, name: 'this offer' }} onSubmit={onSubmit} uploadPhoto={vi.fn()} />);
  return onSubmit;
}
const send = () => screen.getByRole('button', { name: 'Send report' });

describe('the report form', () => {
  it('keeps “Send report” in the footer, outside the part that scrolls, and it still sends the form', async () => {
    const onSubmit = sheet();
    expect(send().closest('footer')).not.toBeNull();
    expect(send().closest('form')).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'Fake shop' }));
    fireEvent.click(send());
    await screen.findByText('Thanks, our team will check.');
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ targetType: 'offer', targetId: id, reason: 'fake_shop' }));
    expect(screen.queryByRole('button', { name: 'Send report' })).toBeNull();
  });

  it('goes to the reasons when none is picked, and shows a refusal next to the button', async () => {
    const onSubmit = sheet(vi.fn().mockRejectedValue(new ApiError(409, { code: 'ALREADY_REPORTED', message: 'x' })));
    fireEvent.click(send());
    await screen.findByText('Pick the reason that fits best.');
    await waitFor(() => expect(document.activeElement).toBe(screen.getAllByRole('radio')[0]));
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('radio', { name: 'Fake shop' }));
    fireEvent.click(send());
    const refusal = await screen.findByText(/You already reported this shop/);
    expect(refusal.closest('footer')).not.toBeNull();
  });
});
