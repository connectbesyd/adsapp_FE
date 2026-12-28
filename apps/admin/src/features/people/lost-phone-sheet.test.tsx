import { type AdminUserDetail, RECOVERY_PROOF_LABELS } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '@/lib/api';
import { UserDetailView } from './people-views';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

const user: AdminUserDetail = {
  id: 'u1',
  name: 'Asha',
  phone: '+919800000001',
  email: null,
  role: 'user',
  status: 'active',
  canReport: true,
  shop: null,
  lastLoginAt: null,
  createdAt: '2026-01-10T07:00:00.000Z',
  counts: { orders: 1, coupons: 0, follows: 0, reports: 0 },
  follows: [],
  recentOrders: [],
  recentCoupons: [],
} as unknown as AdminUserDetail;

const show = (over: Partial<AdminUserDetail> = {}, role: 'support' | 'super_admin' = 'support') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <UserDetailView user={{ ...user, ...over }} role={role} onAction={vi.fn()} />
    </QueryClientProvider>,
  );

describe('lost phone number', () => {
  const post = vi.spyOn(adminApi, 'post');
  beforeEach(() => post.mockReset().mockResolvedValue({ status: 'requested', approvalId: 'a1' }));

  it('support asks for it, with two proofs and a note', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Lost phone number' }));
    fireEvent.change(screen.getByLabelText(/New phone number/), { target: { value: '98000 00002' } });
    fireEvent.click(screen.getByLabelText(RECOVERY_PROOF_LABELS.order));
    fireEvent.click(screen.getByRole('button', { name: 'Send for approval' }));
    await screen.findByText('Tick at least 2 things they proved');
    screen.getByText(/at least 10 characters/);
    expect(post).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText(RECOVERY_PROOF_LABELS.coupon));
    fireEvent.change(screen.getByLabelText(/What happened/), { target: { value: 'SIM stolen, knew the last order' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send for approval' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/admin/users/u1/phone-change', { phone: '+919800000002', proofs: ['order', 'coupon'], reason: 'SIM stolen, knew the last order' }));
  });

  it('says it when the account has an email, and is not there for staff or a blocked account', () => {
    show({ email: 'a@example.com' }, 'super_admin');
    fireEvent.click(screen.getByRole('button', { name: 'Lost phone number' }));
    screen.getByText(/can log in with it and change the number in their profile/);
    screen.getByRole('button', { name: 'Change the number' });
    for (const over of [{ role: 'staff', phone: null }, { status: 'blocked' }, { phone: null }] as Partial<AdminUserDetail>[]) {
      cleanup();
      show(over);
      expect(screen.queryByRole('button', { name: 'Lost phone number' })).toBeNull();
    }
  });
});
