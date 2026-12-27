import { type AdminPlace } from '@adsapp/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlaceBox, type PlacePick } from './place-box';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api', () => ({ adminApi: { get } }));
vi.mock('@/lib/session', () => ({ useAdminSession: () => ({ status: 'authenticated' }) }));

const district = (name: string, state: string, close = false): AdminPlace => ({ kind: 'district', name, district: name, state, pincode: null, shops: 3, close });
const PLACES: Record<string, AdminPlace[]> = {
  '': [district('Ernakulam', 'Kerala'), district('Kollam', 'Kerala')],
  kolam: [district('Kollam', 'Kerala', true)],
  '682024': [{ kind: 'pincode', name: 'Edapally', district: 'Ernakulam', state: 'Kerala', pincode: '682024', shops: 1, close: false }],
};

const onChange = vi.fn();
function Page({ only }: { only?: 'district' }) {
  const [place, setPlace] = useState<PlacePick | null>(null);
  return (
    <PlaceBox
      only={only}
      value={place}
      onChange={(p) => {
        onChange(p);
        setPlace(p);
      }}
    />
  );
}
const show = (only?: 'district') =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Page only={only} />
    </QueryClientProvider>,
  );
const box = () => screen.getByRole<HTMLInputElement>('combobox');

beforeEach(() => {
  onChange.mockReset();
  get.mockReset().mockImplementation((_path: string, { query }: { query: { q?: string } }) => Promise.resolve({ items: PLACES[query.q ?? ''] ?? [] }));
});
afterEach(cleanup);

describe('PlaceBox', () => {
  it('asks nothing until it is used, then drops down the districts', async () => {
    show();
    expect(get).not.toHaveBeenCalled();
    fireEvent.focus(box());
    fireEvent.click(await screen.findByText('Kollam'));
    expect(onChange).toHaveBeenCalledWith({ label: 'Kollam', district: 'Kollam', state: 'Kerala' });
    expect(box().value).toBe('Kollam');
  });

  it('corrects a misspelled district, and Enter takes it', async () => {
    show();
    fireEvent.focus(box());
    fireEvent.change(box(), { target: { value: 'kolam' } });
    expect(await screen.findByText('Did you mean')).toBeTruthy();
    fireEvent.keyDown(box(), { key: 'Enter' });
    await waitFor(() => expect(box().value).toBe('Kollam'));
  });

  it('Enter right after typing waits for the answer to that text', async () => {
    show();
    fireEvent.focus(box());
    await screen.findByText('Ernakulam');
    fireEvent.change(box(), { target: { value: '682024' } });
    fireEvent.keyDown(box(), { key: 'Enter' });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ label: 'Edapally 682024', pincode: '682024' }));
  });

  it('never leaves text in the box that the list is not filtered by', async () => {
    show();
    fireEvent.focus(box());
    fireEvent.click(await screen.findByText('Kollam'));
    fireEvent.change(box(), { target: { value: 'Kolla' } });
    fireEvent.blur(box());
    expect(box().value).toBe('Kollam');
    fireEvent.change(box(), { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(null);
    fireEvent.change(box(), { target: { value: 'nowhere' } });
    expect(await screen.findByText('No place like “nowhere”.')).toBeTruthy();
    fireEvent.blur(box());
    expect(box().value).toBe('');
  });

  it('says so when places cannot load', async () => {
    get.mockRejectedValue(new Error('offline'));
    show();
    fireEvent.focus(box());
    expect(await screen.findByText("Places couldn't load. Try again.")).toBeTruthy();
  });

  it('asks for districts only, without shop counts, on Creators', async () => {
    show('district');
    fireEvent.focus(box());
    await screen.findByText('Kollam');
    expect(get.mock.calls[0]![1].query).toEqual({ only: 'district' });
    expect(screen.queryByText('3 shops')).toBeNull();
  });
});
