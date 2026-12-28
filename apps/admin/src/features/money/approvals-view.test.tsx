import { type Approval, type ApprovalTarget } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { approvalChange } from './approval-facts';
import { ApprovalView } from './approvals-view';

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

const none: ApprovalTarget['change'] = { refund: null, days: null, newUntil: null, atPeriodEnd: null, eventAction: null, blockPoster: false };
const target = (over: Partial<ApprovalTarget> = {}): ApprovalTarget => ({ shop: { id: 's1', name: 'City Clinic' }, title: null, poster: null, payment: null, subscription: null, change: none, ...over });
const payment: ApprovalTarget['payment'] = { id: 'p1', amount: 117900, refundedAmount: 17900, status: 'partially_refunded', paidAt: '2026-12-18T07:00:00.000Z', invoiceNumber: 'AD/2026-27/12', razorpayPaymentId: 'pay_1', packageName: 'Basic' };
const subscription: ApprovalTarget['subscription'] = { id: 'sub1', packageName: 'Premium', amount: 235900, status: 'active', until: '2027-01-17T07:00:00.000Z', renews: true };
const approval = (over: Partial<Approval>): Approval => ({ id: 'a1', type: 'refund', status: 'pending', targetType: 'payment', targetId: 'p1', payload: {}, target: target({ payment }), reason: 'Paid twice', requestedBy: { id: 'm1', name: 'Meera', role: 'manager' }, decidedBy: null, decisionNote: null, decidedAt: null, createdAt: '2026-12-28T07:00:00.000Z', ...over });

describe('approval requests', () => {
  it('shows the shop, the payment and the money before the super admin approves, and says it again in the dialog', async () => {
    const onDecide = vi.fn().mockResolvedValue(undefined);
    const a = approval({ target: target({ payment, change: { ...none, refund: 10000 } }) });
    render(<ApprovalView approval={a} role="super_admin" onDecide={onDecide} />);
    expect(screen.getByRole('link', { name: 'City Clinic' }).getAttribute('href')).toBe('/shops/s1');
    screen.getByText('₹100 goes back through Razorpay');
    screen.getByText('₹1,179');
    screen.getByText(/invoice AD\/2026-27\/12 · ₹179 already refunded/);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    screen.getByText('City Clinic: ₹100 goes back through Razorpay. It happens now.');
    fireEvent.click(screen.getAllByRole('button', { name: 'Approve' }).at(-1)!);
    await waitFor(() => expect(onDecide).toHaveBeenCalledWith(a, true, ''));
  });

  it('says what each kind does', () => {
    // No amount asked for: everything that is left.
    expect(approvalChange(approval({}))).toBe('₹1,000 goes back through Razorpay');
    expect(approvalChange(approval({ type: 'extend_subscription', target: target({ subscription, change: { ...none, days: 7, newUntil: '2027-01-24T07:00:00.000Z' } }) }))).toBe('7 more days, until 24 Jan 2027');
    expect(approvalChange(approval({ type: 'cancel_subscription', target: target({ subscription, change: { ...none, atPeriodEnd: true } }) }))).toBe('The package ends on 17 Jan 2027');
    expect(approvalChange(approval({ type: 'cancel_subscription', target: target({ subscription, change: { ...none, atPeriodEnd: false } }) }))).toBe('The package ends at once, without a refund');
    expect(approvalChange(approval({ type: 'remove_content', targetType: 'event', target: target({ change: { ...none, eventAction: 'remove', blockPoster: true } }) }))).toBe('The event is removed and its poster can’t post events any more');
  });

  it('only the super admin decides', () => {
    render(<ApprovalView approval={approval({})} role="manager" onDecide={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('still opens when the thing is gone, or when the API is older than the panel', () => {
    const { rerender } = render(<ApprovalView approval={approval({ target: null })} role="super_admin" onDecide={vi.fn()} />);
    screen.getByText(/What this was about is gone/);
    rerender(<ApprovalView approval={approval({ target: undefined, payload: { amount: 49900 } })} role="super_admin" onDecide={vi.fn()} />);
    screen.getByText('₹499');
  });
});
