import type { ShopAppointment, ShopAppointmentSession } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionCard } from './session-card';

const token: ShopAppointment = {
  id: 'a1',
  token: '#3',
  tokenNumber: 3,
  isExtra: false,
  expectedAt: '2026-12-28T03:50:00.000Z',
  window: { from: '2026-12-28T03:30:00.000Z', to: '2026-12-28T04:15:00.000Z' },
  name: 'Asha',
  phone: null,
  patient: null,
  source: 'offline',
  status: 'confirmed',
  cancelledBy: null,
  reason: null,
  nextStatuses: ['completed', 'no_show'],
  createdAt: '2026-12-28T03:00:00.000Z',
};
const session: ShopAppointmentSession = {
  start: '09:00',
  end: '11:00',
  minutes: 10,
  firstToken: 1,
  lastToken: 12,
  tokensLeft: 11,
  closed: false,
  closedReason: null,
  over: false,
  appointments: [token],
};
const show = (s: Partial<ShopAppointmentSession>) =>
  render(
    <SessionCard
      s={{ ...session, ...s }}
      busyId={null}
      onAct={vi.fn()}
      onWalkIn={vi.fn()}
      onClose={vi.fn()}
      onReopen={vi.fn()}
    />,
  );
const button = (name: string) => screen.queryByRole('button', { name });

afterEach(cleanup);

describe('SessionCard', () => {
  it('a session still running takes walk-ins and can be closed', () => {
    show({});
    expect(button('Add walk-in')).toBeTruthy();
    expect(button('Close session')).toBeTruthy();
    expect(screen.getByText(/11 left/)).toBeTruthy();
  });

  it('a session that is over takes no walk-ins, but its tokens can still be marked', () => {
    show({ over: true });
    expect(button('Add walk-in')).toBeNull();
    expect(button('Close session')).toBeNull();
    expect(screen.queryByText(/left/)).toBeNull();
    expect(screen.getByText(/Over/)).toBeTruthy();
    expect(button('Done')).toBeTruthy();
    expect(button("Didn't come")).toBeTruthy();
  });

  it('a closed session can be reopened only until it is over', () => {
    show({ closed: true, closedReason: 'Doctor on leave' });
    expect(button('Reopen')).toBeTruthy();
    cleanup();
    show({ closed: true, closedReason: 'Doctor on leave', over: true });
    expect(button('Reopen')).toBeNull();
    expect(screen.getByText('Closed: Doctor on leave')).toBeTruthy();
  });
});
