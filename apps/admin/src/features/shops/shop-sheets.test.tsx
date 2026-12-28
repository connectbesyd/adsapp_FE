import { type AdminShopDetail, type ShopClosePreview } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Blockers, CloseShopForm } from './close-shop-sheet';
import { shopEdits, type ShopEditValues } from './edit-shop-sheet';

vi.mock('@/lib/api', () => ({ adminApi: {} }));
vi.mock('@/lib/queries', () => ({ useAct: vi.fn(), useCategories: vi.fn(), useShopClosePreview: vi.fn() }));
afterEach(cleanup);

const shop = { name: 'City Clinic', description: null, category: { id: 'c1', name: 'Clinics' }, addressLine: '12 Main road', landmark: 'Near the temple', pincode: '682030', landline: '04•••••678' } as unknown as AdminShopDetail;
const same: ShopEditValues = { name: 'City Clinic', description: '', categoryId: 'c1', addressLine: '12 Main road', landmark: 'Near the temple', pincode: '682030', landline: '' };

describe('editing a shop for its owner', () => {
  it('sends only what changed; an emptied box clears it', () => {
    expect(shopEdits(shop, same)).toEqual({});
    expect(shopEdits(shop, { ...same, name: ' City Clinic & Lab ', landmark: '' })).toEqual({ name: 'City Clinic & Lab', landmark: null });
  });

  it('never sends the masked landline support sees, and keeps the number when the box stays empty', () => {
    expect(shopEdits(shop, same)).not.toHaveProperty('landline');
    expect(shopEdits(shop, { ...same, landline: '0484 2345678' })).toEqual({ landline: '0484 2345678' });
    // Everyone else sees the number, so an emptied box removes it.
    expect(shopEdits({ ...shop, landline: '0484 2345678' }, same)).toEqual({ landline: null });
  });
});

const preview: ShopClosePreview = { confirmText: 'close City Clinic', blockers: [], orders: 1, bookings: 3, coupons: 2, offers: 0, staff: 1, package: { name: 'Basic', until: '2027-01-17T07:00:00.000Z', renews: false } };

describe('closing a shop for good', () => {
  it('says what happens, and needs a reason and the typed words', async () => {
    const onClose = vi.fn().mockResolvedValue(undefined);
    render(<CloseShopForm preview={preview} onClose={onClose} />);
    screen.getByText('1 new order is cancelled and the customers are told.');
    screen.getByText('3 upcoming bookings are cancelled and the customers are told.');
    screen.getByText('2 claimed coupons stop working. Those customers get no message.');
    screen.getByText(/The Basic package ends today instead of 17 Jan 2027. No money goes back/);
    expect(screen.queryByText(/offers? end/)).toBeNull();

    const button = screen.getByRole('button', { name: 'Close this shop for good' });
    fireEvent.input(screen.getByLabelText(/Type close City Clinic to confirm/), { target: { value: 'close city' } });
    fireEvent.click(button);
    await screen.findByText('Type “close City Clinic”');
    screen.getByText('Write a reason (at least 3 characters).');
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.input(screen.getByLabelText(/Reason/), { target: { value: 'Owner is moving away' } });
    fireEvent.input(screen.getByLabelText(/to confirm/), { target: { value: 'Close  city clinic' } });
    fireEvent.click(button);
    await waitFor(() => expect(onClose).toHaveBeenCalledWith({ reason: 'Owner is moving away', confirm: 'Close  city clinic' }));
  });

  it('says what has to be done first', () => {
    render(<Blockers role="manager" onCheck={vi.fn()} preview={{ ...preview, package: { name: 'Basic', until: '2027-01-17T07:00:00.000Z', renews: true }, blockers: [{ code: 'orders_on_the_way', count: 2 }, { code: 'package_renews', count: 1 }] }} />);
    screen.getByText(/2 orders are being prepared or on the way/);
    screen.getByText(/The Basic package will be charged again on 17 Jan 2027/);
    expect(screen.getByRole('link', { name: 'request the cancellation' }).getAttribute('href')).toBe('/subscriptions');
  });
});
