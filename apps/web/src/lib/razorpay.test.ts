import { describe, expect, it, vi } from 'vitest';
import { failedAttempts } from './razorpay';

describe('failedAttempts', () => {
  it('does not settle on a failed attempt, so a retry in Checkout can still succeed', () => {
    const reject = vi.fn();
    const outcome = failedAttempts(reject);
    outcome.failed({ error: { description: 'Card declined' } });
    expect(reject).not.toHaveBeenCalled();
  });

  it('reports the last failure when Checkout is closed after one', () => {
    const reject = vi.fn();
    const outcome = failedAttempts(reject);
    outcome.failed({ error: { description: 'Card declined' } });
    outcome.failed({ error: {} });
    outcome.dismissed();
    expect(reject).toHaveBeenCalledWith(new Error('The payment failed.'));
  });

  it('closing without any attempt is an AbortError (nothing to show)', () => {
    const reject = vi.fn();
    failedAttempts(reject).dismissed();
    expect((reject.mock.calls[0]![0] as Error).name).toBe('AbortError');
  });
});
