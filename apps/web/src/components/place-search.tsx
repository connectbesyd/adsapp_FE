'use client';

import { type Place, placeLabel } from '@adsapp/shared';
import { Chip, Field, FieldError, SearchInput, Spinner } from '@adsapp/ui';
import { MapPin } from '@/components/solid-icons';
import { CorrectedSearch } from '@/components/corrected-search';
import { useEffect, useState } from 'react';
import { usePlaces } from '@/queries/community';

/** The value after `ms` of no change (search boxes). */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return v;
}

/**
 * Places by pincode (U-38): pincodes with live shops, named from India Post.
 * Near a point they show as chips; typing a locality searches all of India.
 * Works without GPS or a maps key. Customers search by name only (owner,
 * 25 Dec 2026); `byPincode` (shop setup) also finds and shows pincodes.
 */
export function PlaceSearch({
  near,
  onPick,
  label = 'Search by area',
  byPincode = false,
}: {
  near: { lat: number; lng: number } | null;
  onPick: (place: Place) => void;
  label?: string;
  byPincode?: boolean;
}) {
  const [q, setQ] = useState('');
  const debounced = useDebounced(q);
  /** Only a number typed where pincodes aren't searched. */
  const digits = !byPincode && /^[\d\s]+$/.test(q) && q.trim() !== '';
  const term = !byPincode && /^[\d\s]+$/.test(debounced) ? '' : debounced;
  const searching = term.trim().length >= 2;
  const places = usePlaces(near, term);
  const items = places.data?.items ?? [];

  return (
    <div className="flex flex-col gap-2">
      <Field
        label={label}
        hint={
          digits
            ? 'Type the name of the area, like Edappally.'
            : q.trim().length === 1
              ? `Type at least 2 letters${byPincode ? ' or digits' : ''}.`
              : undefined
        }
      >
        {(p) => (
          <SearchInput
            {...p}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onClear={() => setQ('')}
            placeholder={byPincode ? 'Edappally, 682024…' : 'Edappally, Kochi…'}
            maxLength={60}
            autoComplete="off"
            enterKeyHint="search"
          />
        )}
      </Field>

      {places.isFetching && items.length === 0 ? (
        <Spinner className="py-2" />
      ) : places.isError ? (
        <FieldError>Places couldn't load. Check your connection.</FieldError>
      ) : searching ? (
        items.length === 0 ? (
          <p role="status" className="text-muted text-sm">
            No place with live shops matches “{term.trim()}”.
          </p>
        ) : (
          <>
            <CorrectedSearch to={places.data?.correctedTo} />
            <ul className="flex flex-col" aria-label="Matching places">
              {items.map((p) => (
                <li key={p.pincode}>
                  <button
                    type="button"
                    onClick={() => onPick(p)}
                    className="hover:bg-subtle rounded-control flex min-h-12 w-full items-center gap-3 px-2 text-left"
                  >
                    <span className="bg-accent-soft text-accent-ink flex size-9 shrink-0 items-center justify-center rounded-full">
                      <MapPin className="size-4" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-semibold">{placeLabel(p)}</span>
                      <span className="text-muted text-sm">
                        {byPincode && `${p.pincode} · `}
                        {p.state} · {p.shopCount.toLocaleString('en-IN')}{' '}
                        {p.shopCount === 1 ? 'shop' : 'shops'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )
      ) : items.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-muted text-sm font-semibold">Places near you</p>
          <div className="-mx-1 flex scrollbar-none gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">
            {items.map((p) => (
              <Chip
                key={p.pincode}
                onClick={() => onPick(p)}
                icon={<MapPin className="size-3.5" aria-hidden />}
              >
                {p.name}
                {p.distanceKm != null && (
                  <span className="text-muted font-normal">
                    · {p.distanceKm < 1 ? '<1' : Math.round(p.distanceKm)} km
                  </span>
                )}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
