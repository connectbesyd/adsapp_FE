import { type MyEvent } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventFilterBar } from './event-filter-bar';
import { MyEventsView } from './event-views';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/events/mine',
}));
vi.mock('@/queries/actions', () => ({ useLike: vi.fn() }));

const agent = (extra: string) =>
  vi
    .spyOn(navigator, 'userAgent', 'get')
    .mockReturnValue(`Mozilla/5.0 (Linux; Android 16)${extra}`);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const draft = {
  id: 'e1',
  title: 'Onam fair',
  state: 'draft',
  startsAt: '2027-01-02T04:30:00.000Z',
  endsAt: '2027-01-05T04:30:00.000Z',
  placeName: 'Kakkanad',
  showDays: 5,
  likeCount: 0,
  goingCount: 0,
  images: [],
  poster: null,
  payment: null,
  statusReason: null,
  wentLiveAt: null,
} as unknown as MyEvent;

const show = () =>
  render(
    <>
      <EventFilterBar sort="popular" onSort={vi.fn()} />
      <MyEventsView
        events={[draft]}
        state="ready"
        onRetry={vi.fn()}
        priceLabel="₹99 incl. GST"
        payingId={null}
        onPay={vi.fn()}
        onDelete={vi.fn()}
        onInvoice={vi.fn()}
      />
    </>,
  );
const postLinks = (c: HTMLElement) => c.querySelectorAll('a[href="/events/new"]').length;

describe('posting an event', () => {
  it('can be started and paid for on the website', () => {
    agent(' Chrome/140');
    const { container } = show();
    expect(postLinks(container)).toBe(2);
    expect(screen.getByRole('button', { name: 'Pay ₹99 incl. GST and go live' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Edit' })).toBeTruthy();
  });

  it('is not offered in the phone app; a draft can still be deleted', () => {
    agent(' AdsappApp/0.1.0');
    const { container } = show();
    expect(postLinks(container)).toBe(0);
    expect(container.textContent).not.toMatch(/₹|\bpaid\b|\bpay\b/i);
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy();
  });
});
