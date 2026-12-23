import { ApiError } from '@adsapp/api';
import type { OwnerShop } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationStep } from './wizard-steps';

const shop = {
  location: { lat: 9.28068, lng: 76.48219 },
  addressLine: 'Kakkanad junction',
  landmark: null,
  pincode: '682030',
} as unknown as OwnerShop;

const far = () =>
  new ApiError(422, {
    code: 'PIN_FAR_FROM_PINCODE',
    message: 'far',
    details: {
      pincodePlace: { pincode: '682030', name: 'Kakkanad', district: 'Ernakulam', state: 'Kerala' },
      pinPlace: { pincode: '690106', name: 'Chettikulangara', district: 'Alappuzha', state: 'Kerala' },
      distanceKm: 106,
    },
  });

afterEach(cleanup);

describe('LocationStep: pin far from the PIN code', () => {
  it('names both places, then saves anyway once the owner confirms', async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(far()).mockResolvedValueOnce(undefined);
    render(<LocationStep shop={shop} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));

    await screen.findByText(/near Chettikulangara, Alappuzha, but PIN code 682030 is Kakkanad, Ernakulam/);
    expect(onSubmit.mock.calls[0]![0]).not.toHaveProperty('confirmPinFar');

    fireEvent.click(screen.getByRole('button', { name: /save anyway/ }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    expect(onSubmit.mock.calls[1]![0]).toMatchObject({ pincode: '682030', confirmPinFar: true });
  });

  it('drops the warning when the PIN code changes, and checks again on the next save', async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(far()).mockResolvedValueOnce(undefined);
    render(<LocationStep shop={shop} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await screen.findByText(/Which one is wrong/);

    fireEvent.change(screen.getByLabelText(/PIN code/), { target: { value: '690106' } });
    expect(screen.queryByText(/Which one is wrong/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    expect(onSubmit.mock.calls[1]![0]).toMatchObject({ pincode: '690106' });
    expect(onSubmit.mock.calls[1]![0]).not.toHaveProperty('confirmPinFar');
  });
});
