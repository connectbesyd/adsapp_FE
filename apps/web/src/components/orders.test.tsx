import { type OrderEvent, type OrderStatus } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { OrderTimeline } from './orders';

const steps = (...statuses: OrderStatus[]) => {
  const timeline = statuses.map((status) => ({
    status,
    at: '2026-12-12T07:05:00.000Z',
    by: 'shop',
    reason: null,
  })) as unknown as OrderEvent[];
  render(<OrderTimeline timeline={timeline} status={statuses.at(-1)!} />);
  return screen.getAllByRole('listitem').map((li) => li.querySelector('p')!.textContent);
};

describe('OrderTimeline', () => {
  afterEach(cleanup);

  const three = ['Waiting for the shop', 'Accepted', 'Out for delivery'];

  it('has three steps, from a new order to a delivered one', () => {
    expect(steps('placed')).toEqual(three);
    cleanup();
    expect(steps('placed', 'accepted')).toEqual(three);
    cleanup();
    expect(steps('placed', 'accepted', 'out_for_delivery', 'delivered')).toEqual(three);
  });

  it('shows Preparing when the shop used it', () => {
    expect(steps('placed', 'accepted', 'preparing')).toEqual([
      'Waiting for the shop',
      'Accepted',
      'Preparing',
      'Out for delivery',
    ]);
  });

  it('stops at a rejected or cancelled order', () => {
    expect(steps('placed', 'rejected')).toEqual(['Waiting for the shop', 'Rejected']);
  });
});
