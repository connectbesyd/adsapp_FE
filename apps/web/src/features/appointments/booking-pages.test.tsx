import { type AppointmentAvailability, type ShopCard } from '@adsapp/shared';
import { addDays, todayIso } from '@adsapp/ui';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BookView } from './book-view';
import { BookingRail } from './booking-rail';
import { nextFree } from './customer-views';
import { PickView } from './pick-view';

vi.mock('next/navigation', () => ({
  usePathname: () => '/s/city-clinic/book',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));
const availability = vi.hoisted(() => vi.fn());
vi.mock('@/queries/community', () => ({ useAvailability: availability }));
const nearby = vi.hoisted(() => vi.fn());
vi.mock('@/queries/browse', () => ({ useNearbyBookings: nearby }));
vi.mock('@/features/feed/feed-filters', () => ({ useFeedFilters: vi.fn() }));
vi.mock('@/lib/location', () => ({
  useBrowseLocation: () => ({ location: { lat: 10, lng: 76 }, radiusKm: 1 }),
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
afterEach(cleanup);

const today = todayIso();
const photo = (key: string) => ({
  key,
  url: `https://cdn.test/${key}/md.webp`,
  sizes: {
    sm: `https://cdn.test/${key}/sm.webp`,
    md: `https://cdn.test/${key}/md.webp`,
    lg: `https://cdn.test/${key}/lg.webp`,
  },
});
const meera = {
  id: 'q1',
  name: 'Dr. Meera',
  subtitle: 'ENT',
  description: 'Treats sinus trouble.\nBring old reports.',
  photo: photo('shops/s1/queue/meera'),
  openTill: addDays(today, 6),
  nextDate: today,
  bookable: true,
};
const anil = { ...meera, id: 'q2', name: 'Dr. Anil', subtitle: null, description: null, photo: null };
const session = {
  start: '09:00',
  end: '11:00',
  minutes: 6,
  firstToken: 1,
  lastToken: 20,
  tokensLeft: 18,
  state: 'open' as const,
};
const data = (over: Partial<AppointmentAvailability> = {}): AppointmentAvailability => ({
  shop: { id: 's1', name: 'City Clinic', slug: 'city-clinic', cover: photo('shops/s1/photo/cover') },
  open: true,
  reason: null,
  queues: [meera, anil],
  queueId: 'q1',
  openTill: addDays(today, 6),
  days: [
    { date: today, bookable: true },
    { date: addDays(today, 1), bookable: true },
  ],
  date: today,
  sessions: [session, { ...session, start: '14:00', end: '17:00', state: 'full', tokensLeft: 0 }],
  patientDetails: true,
  ...over,
});

const book = (over: Partial<Parameters<typeof BookView>[0]> = {}) => {
  const props = {
    slug: 'city-clinic',
    queueId: 'q1',
    data: data(),
    state: 'ready' as const,
    onRetry: vi.fn(),
    onDate: vi.fn(),
    defaults: { name: '', phone: '' },
    onBook: vi.fn(),
    booked: null,
    onBookAnother: vi.fn(),
    ...over,
  };
  return { ...render(<BookView {...props} />), props };
};
const bookButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Book token' });

describe('nextFree', () => {
  it('says the next day with tokens', () => {
    expect(nextFree(meera)).toBe('Available today');
    expect(nextFree({ ...meera, nextDate: addDays(today, 1) })).toBe('Available tomorrow');
    expect(nextFree({ ...meera, nextDate: '2099-01-02' })).toBe('Next: Fri, 2 Jan');
    expect(nextFree({ ...meera, bookable: false, nextDate: null })).toBe('No tokens left');
    // An API without `nextDate` yet.
    expect(nextFree({ ...meera, nextDate: null })).toBe('Tokens available');
  });
});

describe('PickView', () => {
  it('shows each doctor as a photo tile that opens their page; initials without a photo', () => {
    const { container } = render(
      <PickView slug="city-clinic" data={data()} state="ready" onRetry={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: 'Choose a doctor' })).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/s/city-clinic/book/q1',
      '/s/city-clinic/book/q2',
    ]);
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(links[1]!.textContent).toContain('A');
  });

  it('doesn’t say "doctor" at a salon', () => {
    render(
      <PickView
        slug="s"
        data={data({ patientDetails: false })}
        state="ready"
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Choose who to book with' })).toBeTruthy();
  });
});

describe('BookView', () => {
  it('has the photo on top, not the other doctors, and the first open time picked', () => {
    const { container, props } = book();
    expect(container.querySelector('img')!.getAttribute('src')).toBe(meera.photo.url);
    expect(screen.getByRole('heading', { level: 1, name: 'Dr. Meera' })).toBeTruthy();
    expect(screen.queryByText('Dr. Anil')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByRole('radio', { name: /^9 AM to 11 AM/ }).getAttribute('aria-checked')).toBe('true');
    expect(bookButton().disabled).toBe(false);
    fireEvent.click(screen.getAllByRole('radio')[1]!);
    expect(props.onDate).toHaveBeenCalledWith(addDays(today, 1));
  });

  it("falls back to the shop's cover photo", () => {
    const { container } = book({ queueId: 'q2', data: data({ queueId: 'q2' }) });
    expect(container.querySelector('img')!.getAttribute('src')).toContain('photo/cover');
  });

  it("never books another doctor's time while this one's days are loading", () => {
    // The tiles' answer (Dr. Meera's sessions) is still what we have on Dr. Anil's page.
    book({ queueId: 'q2' });
    expect(screen.getByRole('heading', { level: 1, name: 'Dr. Anil' })).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(bookButton().disabled).toBe(true);
  });

  it('opens the description as a card from the small button; none without one', () => {
    book();
    fireEvent.click(screen.getByRole('button', { name: 'ENT' }));
    const card = screen.getByRole('dialog', { name: 'Dr. Meera' });
    expect(card.textContent).toContain('ENT · City Clinic');
    expect(card.textContent).toContain('Bring old reports.');
    cleanup();
    // No line under the name: the button says what it is.
    book({ data: data({ queues: [{ ...meera, subtitle: null }] }) });
    expect(screen.getByRole('button', { name: 'About' })).toBeTruthy();
    cleanup();
    book({ queueId: 'q2', data: data({ queueId: 'q2' }) });
    expect(screen.queryByRole('button', { name: 'About' })).toBeNull();
  });

  it('a closed shop says so', () => {
    book({ data: data({ open: false, queues: [], queueId: null }) });
    expect(screen.getByText("City Clinic isn't taking bookings right now")).toBeTruthy();
  });
});

describe('BookingRail', () => {
  const shop = (slug: string) =>
    ({
      id: slug,
      slug,
      name: slug,
      category: null,
      location: { lat: 10, lng: 76.01 },
      isOpenNow: true,
    }) as unknown as ShopCard;
  const rail = (
    d: AppointmentAvailability | undefined,
    queueId: string | null = 'q1',
    shops: ShopCard[] = [],
  ) => {
    nearby.mockReturnValue({ data: shops });
    availability.mockReturnValue({ data: d, isPending: false });
    return render(<BookingRail slug="city-clinic" queueId={queueId} />).container;
  };

  it('lists the other doctors, not the one on the page', () => {
    rail(data());
    expect(screen.getByRole('heading', { name: 'Other doctors' })).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/s/city-clinic/book/q2']);
    expect(links[0]!.textContent).toContain('Dr. AnilAvailable today');
  });

  it('beside the tiles, or a shop with nobody else: other shops near you to book at', () => {
    const shops = [shop('city-clinic'), shop('glow-salon')];
    const hrefs = () =>
      screen.getAllByRole('link', { name: /^Book a token at/ }).map((l) => l.getAttribute('href'));
    rail(data(), null, shops);
    expect(screen.getByRole('heading', { name: 'Book a token near you' })).toBeTruthy();
    expect(hrefs()).toEqual(['/s/glow-salon/book']);
    cleanup();
    rail(data({ queues: [meera] }), 'q1', shops);
    expect(hrefs()).toEqual(['/s/glow-salon/book']);
  });

  it('takes no room when there is nobody else and no shop near, or nothing came', () => {
    expect(rail(data({ queues: [meera] })).innerHTML).toBe('');
    expect(rail(undefined).innerHTML).toBe('');
  });

  it("a doctor who is gone: leaves out the shop's first one, which the page shows", () => {
    rail(data(), 'gone');
    expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/s/city-clinic/book/q2']);
  });
});
