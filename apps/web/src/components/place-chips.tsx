'use client';

import { placeLabel, RADII_KM } from '@adsapp/shared';
import { Chip } from '@adsapp/ui';
import { MapPin } from '@/components/solid-icons';
import { locationStore, type Radius, useBrowseLocation } from '@/lib/location';
import { usePlaces } from '@/queries/community';

/**
 * Places near the browsing location (U-38): pincodes with enough live shops
 * (the server applies `placeMinShops`). A tap browses around that place at
 * its own radius. Hidden when the server returns none.
 */
export function PlaceChips({ className }: { className?: string }) {
  const { location, ready } = useBrowseLocation();
  const places = usePlaces(ready ? location : null, '');
  const items = places.data?.items ?? [];
  if (items.length === 0) return null;
  return (
    <nav aria-label="Places near you" className={className}>
      <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
        {items.map((p) => {
          const label = placeLabel(p);
          const current = location?.label === label;
          return (
            <Chip
              key={p.pincode}
              selected={current}
              className="gap-1 px-3"
              icon={<MapPin className="size-3.5" aria-hidden />}
              onClick={() => {
                if ((RADII_KM as readonly number[]).includes(p.radiusKm)) locationStore.setRadius(p.radiusKm as Radius);
                locationStore.setLocation({ lat: p.lat, lng: p.lng, label, source: 'search' });
              }}
            >
              {p.name} <span className="font-normal opacity-80">· {p.shopCount.toLocaleString('en-IN')}</span>
            </Chip>
          );
        })}
      </div>
    </nav>
  );
}
