import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UpgradeView } from './upgrade-view';

afterEach(cleanup);

const verified = {
  phone: '+919000000001',
  phoneVerified: true,
  email: 'a@example.com',
  emailVerified: true,
  hasGoogle: false,
};
type Shown = Parameters<typeof UpgradeView>[0]['profile'];
const show = (patch: Partial<Shown>, onUpgrade = vi.fn().mockResolvedValue(undefined)) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <UpgradeView profile={{ ...verified, ...patch }} onUpgrade={onUpgrade} onOtherAccount={vi.fn()} />
    </QueryClientProvider>,
  );
  return onUpgrade;
};

describe('registering a shop while logged in', () => {
  it('asks for no codes when phone and email are verified', async () => {
    const onUpgrade = show({});
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(onUpgrade).toHaveBeenCalledTimes(1));
  });

  it('asks only for the email when that is what is missing', () => {
    show({ email: null, emailVerified: false });
    expect(screen.getByRole('heading').textContent).toBe('Verify your email');
    expect(screen.queryByLabelText(/Mobile number/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  });

  it('asks for the phone first when it is not verified', () => {
    show({ phoneVerified: false });
    expect(screen.getByRole('heading').textContent).toBe('Verify your mobile number');
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  });

  it('tells Google users they log in with a code from now on', () => {
    show({ hasGoogle: true });
    expect(screen.getByText(/can't log in with Google/)).toBeTruthy();
  });
});
