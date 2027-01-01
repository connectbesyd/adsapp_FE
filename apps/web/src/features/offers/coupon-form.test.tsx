import { type OwnerOffer } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CouponForm } from './coupon-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  usePathname: () => '/shop/offers/new',
}));
afterEach(cleanup);

const saved = (over: Partial<OwnerOffer> = {}) =>
  ({
    id: 'o1',
    kind: 'coupon',
    couponDesign: 'classic',
    title: '₹100 off on bills above ₹999',
    images: [],
    discountType: 'flat',
    discountValue: 10000,
    buyQty: null,
    getQty: null,
    minBill: 99900,
    terms: null,
    validFrom: '2026-12-29T00:00:00.000Z',
    validTo: '2027-01-29T18:29:00.000Z',
    state: 'live',
    items: [],
    coupon: { totalLimit: 100, claimedCount: 0 },
    locked: false,
    ...over,
  }) as unknown as OwnerOffer;

function show(offer: OwnerOffer | null = null) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<CouponForm offer={offer} items={[]} itemsEnabled={false} onSave={onSave} />);
  const bill = within(screen.getByRole('group', { name: 'Minimum bill' }));
  const save = async () => {
    fireEvent.click(screen.getByRole('button', { name: offer ? 'Save changes' : 'Save draft' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    return (onSave.mock.lastCall as [{ offer: { title: string; minBill: number | null } }])[0]
      .offer;
  };
  return { onSave, bill, save };
}

describe('CouponForm: minimum bill (30 Dec 2026)', () => {
  it('saves the picked amount in paise, and names it in the automatic title', async () => {
    const { bill, save } = show();
    fireEvent.click(bill.getByRole('button', { name: '₹999' }));
    await expect(save()).resolves.toMatchObject({
      minBill: 99900,
      title: '15% off on bills above ₹999',
    });
  });

  it('no minimum is saved as null', async () => {
    const { save } = show();
    await expect(save()).resolves.toMatchObject({ minBill: null, title: '15% off' });
  });

  it('takes any other amount, and asks for it when left empty', async () => {
    const { onSave, bill, save } = show();
    fireEvent.click(bill.getByRole('button', { name: 'Other…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await bill.findByText('Enter the minimum bill, or pick “No minimum”')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.change(bill.getByRole('spinbutton', { name: 'Minimum bill' }), {
      target: { value: '750' },
    });
    await expect(save()).resolves.toMatchObject({
      minBill: 75000,
      title: '15% off on bills above ₹750',
    });
  });

  it('editing: shows the saved amount, and an automatic title follows a new one', async () => {
    const { bill, save } = show(saved());
    expect(bill.getByRole('button', { name: '₹999' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(bill.getByRole('button', { name: '₹499' }));
    await expect(save()).resolves.toMatchObject({
      minBill: 49900,
      title: '₹100 off on bills above ₹499',
    });
  });

  it("editing: keeps the owner's own title", async () => {
    const { save } = show(saved({ title: 'New year special' }));
    await expect(save()).resolves.toMatchObject({ minBill: 99900, title: 'New year special' });
  });

  it('once claimed it is locked, and saving sends the same amount', async () => {
    const { bill, save } = show(saved({ locked: true, minBill: 75000, title: 'New year special' }));
    for (const b of bill.getAllByRole('button'))
      expect((b as HTMLButtonElement).disabled).toBe(true);
    await expect(save()).resolves.toMatchObject({ minBill: 75000 });
  });
});
