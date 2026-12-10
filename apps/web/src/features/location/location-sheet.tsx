'use client';

import { RADII_KM, type SavedLocation } from '@adsapp/shared';
import { Button, Divider, Field, Input, Notice, Segmented, Sheet } from '@adsapp/ui';
import { Crosshair, Home, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { env } from '@/lib/env';
import {
  type BrowseLocation,
  currentPosition,
  DEV_PILOT,
  locationStore,
  type Radius,
  useBrowseLocation,
} from '@/lib/location';

/**
 * Where to browse from (U-02) and how far (U-03). GPS, a place search or a
 * pin (Google Maps, once the browser key exists — PRD §10), or a saved
 * location for logged-in users. Stored on this device only.
 */
export function LocationSheet({
  open,
  onClose,
  savedLocations = [],
}: {
  open: boolean;
  onClose: () => void;
  savedLocations?: SavedLocation[];
}) {
  const { location, radiusKm } = useBrowseLocation();
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  function choose(next: BrowseLocation) {
    locationStore.setLocation(next);
    onClose();
  }

  async function locate() {
    setLocating(true);
    setGpsError(null);
    try {
      const p = await currentPosition();
      choose({ ...p, label: 'Current location', source: 'gps' });
    } catch (e) {
      setGpsError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Your location" description="Shops and offers near this place.">
      <div className="flex flex-col gap-5">
        <Button
          variant="soft"
          size="lg"
          block
          loading={locating}
          leftIcon={<Crosshair className="size-5" />}
          onClick={() => void locate()}
        >
          Use my current location
        </Button>
        {gpsError && <Notice tone="warning">{gpsError}</Notice>}

        <Field
          label="Search for an area"
          hint={env.googleMapsKey ? undefined : 'Place search needs the Google Maps key (PRD §10).'}
        >
          {(p) => (
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3.5 size-5 text-muted" aria-hidden />
              <Input {...p} disabled={!env.googleMapsKey} placeholder="Kakkanad, Palarivattom…" className="pl-11" />
            </div>
          )}
        </Field>

        {savedLocations.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-muted">Saved locations</p>
            {savedLocations.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => choose({ lat: s.lat, lng: s.lng, label: s.label, source: 'saved' })}
                className="flex min-h-12 items-center gap-3 rounded-control px-2 text-left hover:bg-subtle"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
                  <Home className="size-4" aria-hidden />
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold">{s.label}</span>
                  <span className="text-sm text-muted">{[s.line, s.area].filter(Boolean).join(', ')}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {env.isDev && (
          <button
            type="button"
            onClick={() => choose({ ...DEV_PILOT, source: 'pin' })}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-ink hover:underline"
          >
            <MapPin className="size-4" aria-hidden /> Development: use the pilot area ({DEV_PILOT.label})
          </button>
        )}

        <Divider />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink">Show results within</p>
          <Segmented
            label="Radius"
            value={radiusKm}
            onChange={(r) => locationStore.setRadius(r as Radius)}
            options={RADII_KM.map((r) => ({ value: r, label: `${r} km` }))}
          />
        </div>
        {location && (
          <p className="text-sm text-muted">
            Now browsing near <strong className="text-ink">{location.label}</strong>.
          </p>
        )}
      </div>
    </Sheet>
  );
}
