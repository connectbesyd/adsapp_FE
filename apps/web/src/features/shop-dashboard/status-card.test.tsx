import { type ShopStatusCard } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatusCard } from './status-card';

vi.mock('@/components/share-button', () => ({ ShareButton: () => null }));
afterEach(cleanup);

const card: ShopStatusCard = { status: 'suspended', statusReason: 'Owner is moving away', wizardStep: 5, missing: [], publishedAt: null, goLiveAt: null, wentLiveAt: null };
const show = (over: Partial<ShopStatusCard>, owner = true) => render(<StatusCard card={{ ...card, ...over }} shopSlug="city-clinic" shopName="City Clinic" owner={owner} />);

describe('shop status card', () => {
  it('a shop closed for good is not "suspended": nothing to appeal, and the owner can delete the account', () => {
    show({ closedAt: '2026-12-28T07:00:00.000Z' });
    screen.getByText('Your shop closed on 28 Dec 2026');
    screen.getByText(/Owner is moving away/);
    expect(screen.getByRole('link', { name: 'Delete my account' }).getAttribute('href')).toBe('/profile/delete');
    expect(screen.queryByText('Appeal')).toBeNull();
  });

  it('staff see that it closed, without the link', () => {
    show({ closedAt: '2026-12-28T07:00:00.000Z' }, false);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a suspended shop can still appeal (also from an API that sends no closedAt)', () => {
    show({});
    screen.getByText('Your shop is suspended');
    screen.getByRole('link', { name: 'Appeal' });
  });
});
