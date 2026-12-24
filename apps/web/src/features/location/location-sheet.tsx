'use client';

import { placeLabel, RADII_KM, type SavedLocation } from '@adsapp/shared';
import { Button, Divider, Notice, Sheet } from '@adsapp/ui';
import { Crosshair } from 'lucide-react';
import { Home, MapPin } from '@/components/solid-icons';
import { useState } from 'react';
import { toast } from 'sonner';
import { MapPin as MapPinPicker, mapsAvailable } from '@/components/map-pin';
import { PlaceSearch } from '@/components/place-search';
import { RadiusSlider } from '@/components/radius-slider';
import { env } from '@/lib/env';
import {
  type BrowseLocation,
  currentPosition,
  DEV_PILOT,
  locationStore,
  type Radius,
  useBrowseLocation,
} from '@/lib/location';
import { fetchPlaceName } from '@/queries/community';

/**
 * Where to browse from (U-02) and how far (U-03). GPS, a place (a pincode
 * with live shops, U-38: nearby chips or a search by name or PIN code), or a
 * saved location for logged-in users. Stored on this device only.
 */
export function LocationSheet({
  open,
  onClose,
  savedLocations = [],
  onReopen,
}: {
  open: boolean;
  onClose: () => void;
  savedLocations?: SavedLocation[];
  /** Opens this sheet again (from the "approximate location" toast). */
  onReopen?: () => void;
}) {
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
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
      choose({ lat: p.lat, lng: p.lng, label: 'Current location', source: 'gps' });
      // The feed doesn't wait for the name; without one "Current location" stays.
      void fetchPlaceName(p)
        .then((name) => name && locationStore.nameGps(p, name))
        .catch(() => undefined);
      if (p.accuracy > 500) toast.info('Location is approximate. Pick your area for better results.', { action: { label: 'Pick area', onClick: () => onReopen?.() } });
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

        <PlaceSearch
          near={location}
          onPick={(place) => {
            // A place opens at its own radius (the smallest that covers most of its shops).
            locationStore.setRadius(((RADII_KM as readonly number[]).includes(place.radiusKm) ? place.radiusKm : radiusKm) as Radius);
            choose({ lat: place.lat, lng: place.lng, label: placeLabel(place), source: 'search' });
          }}
        />

        {mapsAvailable() && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-ink">Or drop a pin</p>
            <MapPinPicker value={pin} fallbackCenter={location} onChange={setPin} className="h-52 w-full overflow-hidden rounded-card bg-subtle" />
            <Button variant="outline" disabled={!pin} onClick={() => pin && choose({ ...pin, label: 'Pinned place', source: 'pin' })}>
              Use this pin
            </Button>
          </div>
        )}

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
        <RadiusSlider value={radiusKm} onChange={(r) => locationStore.setRadius(r)} />
        {location && (
          <p className="text-sm text-muted">
            Now browsing: <strong className="text-ink">{location.label}</strong>
          </p>
        )}
      </div>
    </Sheet>
  );
}
