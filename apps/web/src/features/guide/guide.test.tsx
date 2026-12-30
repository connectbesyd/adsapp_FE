import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Guide } from './guide';
import { guideSteps } from './guide-steps';
import { guideStore } from './guide-store';
import { locationStore } from '@/lib/location';

const session = vi.hoisted(() => ({ user: null as { role: string } | null }));
vi.mock('@/lib/session', () => ({ useUserSession: () => session }));

const nearby = vi.hoisted(() => ({ items: [] as object[] }));
vi.mock('@/queries/community', () => ({ useEventFeed: () => ({ data: { pages: [{ items: nearby.items }] } }) }));
const event = (id: string, title: string, lat: number) => ({
  id,
  title,
  startsAt: '2027-01-02T04:30:00.000Z',
  placeName: 'Kakkanad',
  location: { lat, lng: 76.3419 },
  images: [],
  poster: null,
});

const KEY = 'adsapp.guide';
const hidden = { hidden: true } as const; // jsdom's <dialog> has no showModal of its own
const button = (name: string) => screen.getByRole('button', { name, ...hidden });

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});
afterEach(() => {
  cleanup();
  nearby.items = [];
  act(() => guideStore.leave());
});

describe('the mascot guide', () => {
  it('asks first; "No, thanks" is remembered and ends it', () => {
    act(() => guideStore.ask());
    render(<Guide />);
    expect(screen.getByText('Need a hand?')).toBeTruthy();
    expect(localStorage.getItem(KEY)).toBeNull();
    fireEvent.click(button('No, thanks'));
    expect(guideStore.get().phase).toBe('off');
    expect(localStorage.getItem(KEY)).toBe('done');
    expect(guideStore.answered()).toBe(true);
  });

  it('"Yes" goes through every step, opening the + menu only for what is in it', () => {
    act(() => guideStore.ask());
    render(<Guide />);
    fireEvent.click(button('Yes, show me'));
    const steps = guideSteps({ phone: true, signedIn: false, owner: false, events: false, postsEvents: true });
    steps.forEach((step, i) => {
      expect(screen.getByRole('heading', hidden).textContent).toBe(step.title);
      expect(guideStore.get().menu).toBe(!!step.menu);
      fireEvent.click(button(i === steps.length - 1 ? 'Done' : 'Next'));
    });
    expect(screen.getByText('You’re all set!')).toBeTruthy();
    expect(guideStore.get().menu).toBe(false);
    fireEvent.click(button('Start exploring'));
    expect(guideStore.get().phase).toBe('off');
  });

  it('shows the closest events in the events step, with how far they are', () => {
    nearby.items = [event('a', 'Year-end sale', 10.0175), event('b', 'Carol night', 10.0235), event('c', 'Far away fair', 10.05)];
    locationStore.setLocation({ lat: 10.0159, lng: 76.3419, label: 'Kakkanad', source: 'pin' });
    act(() => guideStore.start());
    render(<Guide />);
    expect(screen.queryByText('Year-end sale')).toBeNull();
    for (let i = 0; i < 3; i++) fireEvent.click(button('Next'));
    expect(screen.getByRole('heading', hidden).textContent).toBe('Events near you');
    const rows = screen.getAllByRole('listitem', hidden).map((li) => li.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatch(/Year-end sale.*2 Jan.*200 m away/);
    expect(rows[1]).toContain('Carol night');
    fireEvent.click(button('Next'));
    expect(screen.queryByText('Year-end sale')).toBeNull();
  });

  it('can go back and can be closed at any step', () => {
    act(() => guideStore.start());
    render(<Guide />);
    expect(screen.queryByRole('button', { name: 'Back', ...hidden })).toBeNull();
    fireEvent.click(button('Next'));
    fireEvent.click(button('Back'));
    expect(screen.getByRole('heading', hidden).textContent).toBe('Start with your place');
    fireEvent.click(button('Close the guide'));
    expect(guideStore.get()).toEqual({ phase: 'off', menu: false });
  });
});

describe('guideSteps', () => {
  const ids = (phone: boolean) => guideSteps({ phone, signedIn: false, owner: false, events: false, postsEvents: true }).map((s) => s.id);

  it('covers offers, coupons, events, posting and the profile; the + button on phones only', () => {
    expect(ids(true)).toEqual(['location', 'offers', 'coupons', 'events', 'plus', 'business', 'post-event', 'book', 'profile']);
    expect(ids(false)).not.toContain('plus');
  });

  it('leaves out posting an event where it cannot be paid for (the phone apps)', () => {
    const steps = guideSteps({ phone: true, signedIn: false, owner: false, events: false, postsEvents: false });
    expect(steps.map((s) => s.id)).not.toContain('post-event');
  });

  it('talks to shop owners about their dashboard, not about listing a shop', () => {
    const step = guideSteps({ phone: true, signedIn: true, owner: true, events: false, postsEvents: true }).find((s) => s.id === 'business')!;
    expect(step.body).toContain('dashboard');
    expect(step.body).not.toContain('List it');
  });
});
