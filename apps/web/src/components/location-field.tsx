'use client';

import { placeLabel } from '@adsapp/shared';
import { Button, Field, FieldError, Input, Notice } from '@adsapp/ui';
import { Crosshair, Navigation } from 'lucide-react';
import { MapPin as MapPinIcon } from '@/components/solid-icons';
import { useState } from 'react';
import { MapPin, mapsAvailable } from '@/components/map-pin';
import { PlaceSearch } from '@/components/place-search';
import { currentPosition, useBrowseLocation } from '@/lib/location';

export interface PlacedAt {
  location: { lat: number; lng: number } | null;
  placeName: string;
}

/**
 * Where something happens or was filmed (events U-31, videos U-25): GPS, the
 * browsing location, or a place found by name or PIN code. No maps key needed.
 * The server checks the point (OUTSIDE_SERVICE_AREA outside India).
 */
export function LocationField({
  value,
  onChange,
  disabled,
  error,
  nameError,
  nameMax,
  label = 'Where',
}: {
  value: PlacedAt;
  onChange: (v: PlacedAt) => void;
  disabled?: boolean;
  error?: string;
  nameError?: string;
  nameMax: number;
  label?: string;
}) {
  const browse = useBrowseLocation();
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function gps() {
    setLocating(true);
    setGpsError(null);
    try {
      const p = await currentPosition();
      onChange({ location: { lat: p.lat, lng: p.lng }, placeName: value.placeName });
      if (p.accuracy > 500) setGpsError(`Location is approximate (about ${Math.round(p.accuracy / 100) / 10} km). Search the area or drag the pin if it is off.`);
    } catch (e) {
      setGpsError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-bold text-ink">
        {label} <span className="text-danger" aria-hidden>*</span>
      </legend>
      <div className="rounded-control border-line bg-subtle flex items-center gap-3 border px-3.5 py-2.5">
        <MapPinIcon className="text-accent-ink size-5 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1 text-sm">
          {value.location ? (
            <>
              Pinned at <span className="text-muted font-mono text-sm">{value.location.lat.toFixed(5)}, {value.location.lng.toFixed(5)}</span>
            </>
          ) : (
            <span className="text-muted">No place chosen yet</span>
          )}
        </p>
      </div>
      {error && (
        <FieldError>
          {error}
        </FieldError>
      )}
      {!disabled && (
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" size="sm" loading={locating} leftIcon={<Crosshair className="size-4" />} onClick={() => void gps()}>
            Use my GPS
          </Button>
          {browse.location && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Navigation className="size-4" />}
              onClick={() => onChange({ location: { lat: browse.location!.lat, lng: browse.location!.lng }, placeName: value.placeName || (browse.location!.source === 'gps' ? '' : browse.location!.label) })}
            >
              Use {browse.location.label}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setSearching((s) => !s)} aria-expanded={searching}>
            {searching ? 'Hide search' : 'Search area or PIN code'}
          </Button>
        </div>
      )}
      {gpsError && <Notice tone="warning">{gpsError}</Notice>}
      {!disabled && mapsAvailable() && (
        <MapPin value={value.location} fallbackCenter={browse.location} onChange={(p) => onChange({ ...value, location: p })} className="rounded-card bg-subtle h-56 w-full overflow-hidden" />
      )}
      {searching && !disabled && (
        <PlaceSearch
          near={browse.location}
          label="Find the area"
          onPick={(p) => {
            onChange({ location: { lat: p.lat, lng: p.lng }, placeName: value.placeName || placeLabel(p) });
            setSearching(false);
          }}
        />
      )}
      <Field label="Place name" required hint="The venue or area people will see, e.g. “Town Hall, Kakkanad”." error={nameError}>
        {(p) => <Input icon={<MapPinIcon />} {...p} value={value.placeName} maxLength={nameMax} disabled={disabled} onChange={(e) => onChange({ ...value, placeName: e.target.value })} />}
      </Field>
    </fieldset>
  );
}
