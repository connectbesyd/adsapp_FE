import type { Category, OwnerShop } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ReferralStep } from './referral-step';
import { BasicsStep, PhotosStep } from './wizard-steps';

vi.mock('@/lib/shrink-image', () => ({ shrinkImage: (f: File) => Promise.resolve(f) }));
// The real picker is a search popover; the form only needs its value.
vi.mock('@/components/category-select', () => ({
  CategorySelect: ({ onChange }: { onChange: (id: string) => void }) => (
    <button type="button" onClick={() => onChange('0195a1b2-0000-7000-8000-0000000000c1')}>
      pick category
    </button>
  ),
}));
beforeAll(() => {
  URL.createObjectURL = () => 'blob:logo';
});
afterEach(cleanup);

const photo = (n: number) => ({ key: `k${n}`, url: `/k${n}`, sizes: { sm: '', md: '', lg: '' } });

describe('BasicsStep for a new shop', () => {
  it('takes the logo before the shop exists and hands it over as a file', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const upload = vi.fn();
    const { container } = render(
      <BasicsStep shop={null} categories={[] as Category[]} upload={upload} onSubmit={onSubmit} />,
    );
    const file = new File(['x'], 'logo.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [file] } });
    await screen.findByRole('button', { name: 'Remove logo' });
    fireEvent.change(screen.getByLabelText(/Shop name/), { target: { value: 'City Bakery' } });
    fireEvent.click(screen.getByText('pick category'));
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ name: 'City Bakery', logo: null });
    expect(onSubmit.mock.calls[0]![1]).toBe(file);
    expect(upload).not.toHaveBeenCalled(); // uploads need the shop's id
  });
});

describe('PhotosStep', () => {
  it('has 4 places, the first marked as the cover, and saves the keys in order', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const shop = { photos: [1, 2, 3, 4].map(photo) } as unknown as OwnerShop;
    render(<PhotosStep shop={shop} upload={vi.fn()} onSubmit={onSubmit} />);
    expect(screen.getByText('4 of 4')).toBeTruthy();
    expect(screen.getByText('Cover')).toBeTruthy();
    expect(screen.queryByText('Add photo')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ photos: ['k1', 'k2', 'k3', 'k4'] }));
  });
});

describe('ReferralStep', () => {
  it('hands over the code in capitals, or null when skipped', async () => {
    const onDone = vi.fn();
    render(<ReferralStep code={null} onDone={onDone} />);
    fireEvent.change(screen.getByLabelText(/Referral code/), { target: { value: ' adhi-25-w ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(onDone).toHaveBeenLastCalledWith('ADHI-25-W'));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onDone).toHaveBeenLastCalledWith(null);
  });
});
