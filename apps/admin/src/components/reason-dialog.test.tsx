import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ReasonDialog } from './reason-dialog';

// jsdom has no showModal().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(cleanup);

describe('the reason box', () => {
  it('keeps what is typed, counts it and sends it', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <div data-testid="page">
        <ReasonDialog
          open
          onClose={vi.fn()}
          title="Suspend?"
          confirmLabel="Suspend shop"
          onConfirm={onConfirm}
        />
      </div>,
    );
    // A browser lets React redraw between the listeners of one key press; jsdom doesn't. Without
    // this, a listener on the box itself that redraws it (it lost the text, 27 Dec 2026) passes.
    screen.getByTestId('page').addEventListener('input', () => flushSync(() => {}));

    const box = screen.getByLabelText<HTMLTextAreaElement>(/Reason/);
    for (const text of ['Fake', 'Fake shop']) fireEvent.input(box, { target: { value: text } });
    expect(box.value).toBe('Fake shop');
    expect(screen.getByText('9 / 300')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Suspend shop' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('Fake shop'));
  });
});
