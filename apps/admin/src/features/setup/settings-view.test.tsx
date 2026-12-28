import { type PlatformSettings } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTING_GROUPS } from './setting-groups';
import { SettingsView } from './settings-view';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const settings = {
  ...Object.fromEntries(SETTING_GROUPS.flatMap((g) => g.fields).map((f) => [f.key, f.kind === 'switch' ? false : 5])),
  eventPrice: 19900,
} as unknown as PlatformSettings;
const group = (slug: string) => SETTING_GROUPS.find((g) => g.slug === slug)!;
const box = (name: RegExp) => screen.getByLabelText<HTMLInputElement>(name);

describe('one page of settings', () => {
  it('shows only its own group and saves only what changed, in paise', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<SettingsView group={group('events')} settings={settings} role="super_admin" onSave={onSave} />);
    expect(screen.queryByLabelText(/Grace days/)).toBeNull();
    expect(box(/Price per event/).value).toBe('199');
    fireEvent.change(box(/Price per event/), { target: { value: '249.5' } });
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' });
    await waitFor(() => expect(save.disabled).toBe(false));
    fireEvent.click(save);
    await waitFor(() => expect(onSave).toHaveBeenCalledExactlyOnceWith({ eventPrice: 24950 }));
    await waitFor(() => expect(save.disabled).toBe(true));
  });

  it('asks before another page throws away unsaved changes', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(
      <>
        <a href="/another-page">Another page</a>
        <SettingsView group={group('events')} settings={settings} role="super_admin" onSave={vi.fn()} />
      </>,
    );
    fireEvent.change(box(/Longest an event/), { target: { value: '9' } });
    await screen.findByText('You have changes that are not saved.');
    expect(fireEvent.click(screen.getByRole('link', { name: 'Another page' }))).toBe(false);
    expect(ask).toHaveBeenCalledOnce();
  });

  it('is read-only for everyone but the super admin', () => {
    render(<SettingsView group={group('creators')} settings={settings} role="admin" onSave={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Save settings' })).toBeNull();
    expect(box(/Minimum subscribers/).matches(':disabled')).toBe(true);
    expect(screen.getByText(/Only the super admin can change this/)).toBeTruthy();
  });

  it('leaves out a setting an older API does not send, and still saves the others', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const older = { ...settings, adminRefundLimit: undefined } as unknown as PlatformSettings;
    render(<SettingsView group={group('billing')} settings={older} role="super_admin" onSave={onSave} />);
    expect(screen.queryByLabelText(/Refund an admin can approve/)).toBeNull();
    fireEvent.change(box(/Grace days/), { target: { value: '4' } });
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' });
    await waitFor(() => expect(save.disabled).toBe(false));
    fireEvent.click(save);
    await waitFor(() => expect(onSave).toHaveBeenCalledExactlyOnceWith({ graceDays: 4 }));
  });

  it('every setting is on exactly one page', () => {
    const keys = SETTING_GROUPS.flatMap((g) => g.fields.map((f) => f.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
