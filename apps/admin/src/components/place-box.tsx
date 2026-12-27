'use client';

import { type AdminPlace } from '@adsapp/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { placesQuery, usePlaces } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';
import { MapPin } from './icons';
import { SuggestBox, type Suggestion } from './suggest-box';

/** The chosen place, as the API's filters take it, with the text shown in the box. */
export interface PlacePick {
  label: string;
  pincode?: string;
  district?: string;
  state?: string;
}

function toPick(p: AdminPlace): PlacePick {
  if (p.kind === 'pincode') return { label: p.name === p.pincode ? p.name : `${p.name} ${p.pincode}`, pincode: p.pincode! };
  if (p.kind === 'state') return { label: p.name, state: p.name };
  // With its state: five district names (Aurangabad…) exist in two.
  return { label: p.name, district: p.name, state: p.state! };
}

/** Tells a district from the town of the same name ("Ernakulam"). */
function placeSub(p: AdminPlace): string {
  if (p.kind === 'state') return 'Whole state';
  if (p.kind === 'district') return `District · ${p.state}`;
  return p.district ? `${p.pincode} · ${p.district}, ${p.state}` : "Not in India Post's list";
}

function toRow(p: AdminPlace, typed: boolean, counts: boolean): Suggestion & { place: AdminPlace } {
  return {
    key: `${p.kind}-${p.pincode ?? p.name}-${p.state}`,
    label: p.name,
    sub: placeSub(p),
    icon: <MapPin className="text-primary size-5" aria-hidden />,
    aside: counts ? `${p.shops.toLocaleString('en-IN')} ${p.shops === 1 ? 'shop' : 'shops'}` : undefined,
    group: p.close ? 'Did you mean' : p.kind === 'pincode' ? 'Places' : typed ? 'Districts and states' : 'Districts with shops',
    place: p,
  };
}

/**
 * Filter by place: a drop-down of districts that narrows while typing, with states, localities and
 * PIN codes, older names ("Calicut") and misspelled ones (GET /admin/places). Only a suggestion
 * that was taken filters the list, by a tap or Enter for the first one; other text goes away when
 * the box is left, so the box always says what the list is filtered by.
 */
export function PlaceBox({ value, onChange, only, placeholder = 'District, state or PIN code', className }: { value: PlacePick | null; onChange: (place: PlacePick | null) => void; only?: 'district'; placeholder?: string; className?: string }) {
  const [text, setText] = useState(value?.label ?? '');
  /** Nothing is asked before the box is used. */
  const [used, setUsed] = useState(false);
  const qc = useQueryClient();
  const typed = text.trim();
  const term = useDebounced(typed, 200);
  const places = usePlaces(term, only, used);
  const settled = term === typed && !places.isPlaceholderData;

  function pick(place: AdminPlace) {
    const next = toPick(place);
    setText(next.label);
    onChange(next);
  }

  async function takeFirst() {
    if (!typed || typed === value?.label) return;
    // What was typed last may not have been asked yet; when it fails, the list says so.
    const list = await qc.fetchQuery(placesQuery(typed, only)).catch(() => null);
    if (list?.items[0]) pick(list.items[0]);
  }

  return (
    <SuggestBox
      className={className}
      aria-label={placeholder}
      placeholder={placeholder}
      maxLength={60}
      value={text}
      onChange={(next) => {
        setText(next);
        if (!next.trim() && value) onChange(null);
      }}
      onFocus={(e) => {
        setUsed(true);
        e.target.select();
      }}
      items={(places.data?.items ?? []).map((p) => toRow(p, term !== '', !only))}
      onPick={(row) => pick(row.place)}
      loading={places.isPending || !settled}
      empty={places.isError ? "Places couldn't load. Try again." : typed ? `No place like “${typed}”.` : 'Type a place.'}
      onEnter={() => void takeFirst()}
      onLeave={() => setText(value?.label ?? '')}
    />
  );
}
