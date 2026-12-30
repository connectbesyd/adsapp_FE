import { type BillingOverview, type PlanList, type PublicPackage } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BillingView } from './billing-view';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/shop/billing',
}));
vi.mock('@/features/business/package-picker', () => ({
  PackagePicker: () => <p>₹499/month Pay</p>,
}));

const agent = (extra: string) =>
  vi
    .spyOn(navigator, 'userAgent', 'get')
    .mockReturnValue(`Mozilla/5.0 (Linux; Android 16)${extra}`);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const usage = { used: 0, limit: 1 };
const feature = { active: false, availableOnPlan: false } as unknown as BillingOverview['delivery'];
const free = {
  plan: { code: 'free', name: 'Free' },
  package: { code: 'free', planCode: 'free', name: 'Free' } as PublicPackage,
  subscription: null,
  scheduled: null,
  delivery: feature,
  appointments: feature,
  queuePacks: 0,
  usage: {
    offers: usage,
    coupons: usage,
    banners: usage,
    staff: usage,
    items: usage,
    orders: usage,
  },
  paymentsEnabled: true,
  cancelRefund: null,
  refundRequest: null,
} as unknown as BillingOverview;
const plans = {
  gstPercent: 18,
  queuePack: { priceMonthly: 0 },
  packages: [],
} as unknown as PlanList;

const show = (billing = free) =>
  render(
    <BillingView
      billing={billing}
      plans={plans}
      payments={[]}
      onOpenInvoice={vi.fn()}
      onSubscribe={vi.fn()}
      onCancelPlan={vi.fn()}
    />,
  );

describe('Plan & billing', () => {
  it('sells packages on the website', () => {
    agent(' Chrome/140');
    show();
    expect(screen.getByRole('heading', { name: 'Packages' })).toBeTruthy();
    expect(screen.getByText(/need a paid package/)).toBeTruthy();
  });

  it('sells and prices nothing in the phone app, but keeps the package and the invoices', () => {
    agent(' AdsappApp/0.1.0');
    const { container } = show();
    expect(container.textContent).not.toMatch(/₹|GST|Pay\b|paid package|website|adsapp\.in/);
    expect(screen.queryByRole('heading', { name: 'Packages' })).toBeNull();
    expect(screen.getByText('Live offers')).toBeTruthy();
    expect(screen.getByText('Payments and invoices')).toBeTruthy();
  });

  it('does not send an owner in the app to Razorpay when a payment failed', () => {
    agent(' AdsappApp/0.1.0');
    const { container } = show({
      ...free,
      subscription: {
        status: 'past_due',
        amount: 58900,
        currentPeriodEnd: '2027-01-10T00:00:00.000Z',
        graceUntil: '2027-01-13T00:00:00.000Z',
        cancelAtPeriodEnd: false,
        manual: false,
      } as unknown as BillingOverview['subscription'],
    });
    expect(container.textContent).not.toContain('Razorpay');
  });
});
