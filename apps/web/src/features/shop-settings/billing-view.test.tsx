import { type BillingOverview, type PlanList, type PublicPackage } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BillingView } from './billing-view';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/shop/billing',
}));
vi.mock('@/features/business/package-picker', () => ({
  PackagePicker: () => <p>₹499/month Pay</p>,
}));

// jsdom's <dialog> has no showModal / close of its own.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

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
} as unknown as BillingOverview;
const plans = {
  gstPercent: 18,
  queuePack: { priceMonthly: 0 },
  packages: [{ code: 'basic', planCode: 'basic', name: 'Basic', priceMonthly: 49900, buyable: true }],
} as unknown as PlanList;

const DAY = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();
const summary = (extra: object) =>
  ({
    packageCode: 'basic',
    packageName: 'Basic',
    queuePacks: 0,
    status: 'active',
    amount: 58900,
    currentPeriodEnd: inDays(15),
    cancelAtPeriodEnd: false,
    manual: false,
    ...extra,
  }) as unknown as NonNullable<BillingOverview['subscription']>;
const basic = (
  subscription: BillingOverview['subscription'],
  scheduled: BillingOverview['scheduled'] = null,
): BillingOverview => ({
  ...free,
  plan: { code: 'basic', name: 'Basic' } as BillingOverview['plan'],
  package: { code: 'basic', planCode: 'basic', name: 'Basic' } as PublicPackage,
  subscription,
  scheduled,
});

const show = (billing = free) => {
  const onSubscribe = vi.fn(() => Promise.resolve());
  const onCancelPlan = vi.fn(() => Promise.resolve());
  const view = render(
    <BillingView
      billing={billing}
      plans={plans}
      payments={[]}
      onOpenInvoice={vi.fn()}
      onSubscribe={onSubscribe}
      onCancelPlan={onCancelPlan}
    />,
  );
  return { ...view, onSubscribe, onCancelPlan };
};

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

  it('cancelling keeps the paid month and promises no refund, however new the package is', () => {
    agent(' Chrome/140');
    show({
      ...free,
      plan: { code: 'basic', name: 'Basic' } as BillingOverview['plan'],
      subscription: {
        status: 'active',
        amount: 58900,
        currentPeriodEnd: '2027-01-30T06:00:00.000Z',
        cancelAtPeriodEnd: false,
        manual: false,
      } as unknown as BillingOverview['subscription'],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel plan' }));
    const sheet = screen.getByRole('dialog');
    expect(sheet.textContent).toContain('Basic stays on until');
    expect(sheet.textContent).not.toMatch(/refund|back within/i);
    expect(screen.getByRole('button', { name: 'Yes, cancel plan' })).toBeTruthy();
  });

  it('autopay cancelled in the UPI app: says it ends and offers Resume, with nothing left to cancel', () => {
    agent(' Chrome/140');
    const { container, onSubscribe } = show(basic(summary({ cancelAtPeriodEnd: true })));
    expect(screen.getByText('Ends soon')).toBeTruthy();
    expect(container.textContent).toContain('no more payments are taken');
    expect(container.textContent).not.toContain('Renews');
    expect(screen.queryByRole('button', { name: 'Cancel plan' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Resume ₹588\.82\/month$/ }));
    expect(onSubscribe).toHaveBeenCalledWith('basic', 0);
  });

  it('a failed renewal can be paid from the page', () => {
    agent(' Chrome/140');
    const { onSubscribe } = show(
      basic(summary({ status: 'past_due', currentPeriodEnd: inDays(-1), graceUntil: inDays(2) })),
    );
    fireEvent.click(screen.getByRole('button', { name: /^Pay now ₹588\.82\/month$/ }));
    expect(onSubscribe).toHaveBeenCalledWith('basic', 0);
  });

  it('cancelling after a failed renewal says the package ends now', () => {
    agent(' Chrome/140');
    show(basic(summary({ status: 'past_due', currentPeriodEnd: inDays(-1), graceUntil: inDays(2) })));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel plan' }));
    const sheet = screen.getByRole('dialog');
    expect(sheet.textContent).toContain('Basic ends now');
    expect(sheet.textContent).not.toContain('stays on until');
  });

  it('offers no Resume or Pay now in the phone app', () => {
    agent(' AdsappApp/0.1.0');
    for (const s of [summary({ cancelAtPeriodEnd: true }), summary({ status: 'past_due' })]) {
      const { container } = show(basic(s));
      expect(container.textContent).not.toMatch(/₹|Resume|Pay now|website|adsapp\.in/);
      cleanup();
    }
  });

  it('a package waiting to start still charges, so it can be cancelled', () => {
    agent(' Chrome/140');
    const { container } = show(
      basic(summary({ cancelAtPeriodEnd: true }), summary({ status: 'pending', startsAt: inDays(15) })),
    );
    expect(container.textContent).toContain('Basic starts on');
    expect(container.textContent).not.toContain('no more payments are taken');
    expect(screen.queryByRole('button', { name: /^Resume/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel plan' }));
    expect(screen.getByRole('dialog').textContent).toContain('is cancelled too');
  });

  it('a waiting package whose first payment is late can be paid by hand', () => {
    agent(' Chrome/140');
    const { container, onSubscribe } = show({
      ...free,
      scheduled: summary({ status: 'pending', startsAt: inDays(-1) }),
    });
    expect(container.textContent).toContain("hasn't arrived yet");
    expect(container.textContent).not.toContain('Basic starts on');
    fireEvent.click(screen.getByRole('button', { name: /^Pay now ₹588\.82\/month$/ }));
    expect(onSubscribe).toHaveBeenCalledWith('basic', 0);
  });
});
