'use client';

import { useEffect, useRef, useState } from 'react';
import { env } from '@/lib/env';

/**
 * A map with one draggable pin (Google Maps JavaScript API). Rendered only
 * when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set; without it, callers offer GPS
 * and place search instead. The pin is a hint for the person: the server
 * checks the point it receives.
 */

interface LatLng {
  lat: number;
  lng: number;
}
interface GMarker {
  getPosition(): { lat(): number; lng(): number } | null;
  setPosition(p: LatLng): void;
  addListener(ev: string, cb: () => void): void;
}
interface GMap {
  panTo(p: LatLng): void;
  setZoom(z: number): void;
  addListener(ev: string, cb: (e: { latLng?: { lat(): number; lng(): number } }) => void): void;
}
interface GMaps {
  Map: new (el: HTMLElement, opts: Record<string, unknown>) => GMap;
  Marker: new (opts: Record<string, unknown>) => GMarker;
}
/** The Maps globals (kept apart from the Google sign-in typing on `window.google`). */
const w = () => window as unknown as { google?: { maps?: GMaps }; __adsappMapsReady?: () => void };

let loading: Promise<GMaps> | null = null;
function loadMaps(key: string): Promise<GMaps> {
  const g = w().google?.maps;
  if (g?.Map) return Promise.resolve(g);
  loading ??= new Promise<GMaps>((resolve, reject) => {
    w().__adsappMapsReady = () => {
      const maps = w().google?.maps;
      if (maps) resolve(maps);
      else reject(new Error('Maps missing'));
    };
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&callback=__adsappMapsReady&v=weekly`;
    s.async = true;
    s.onerror = () => {
      loading = null;
      reject(new Error("The map couldn't load."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export const mapsAvailable = () => !!env.googleMapsKey;

export function MapPin({ value, onChange, fallbackCenter, className }: { value: LatLng | null; onChange: (p: LatLng) => void; fallbackCenter?: LatLng | null; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<GMap | null>(null);
  const marker = useRef<GMarker | null>(null);
  const changeRef = useRef(onChange);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    changeRef.current = onChange;
  }, [onChange]);

  const start = value ?? fallbackCenter ?? { lat: 10.0159, lng: 76.3419 };

  useEffect(() => {
    if (!env.googleMapsKey) return;
    let cancelled = false;
    loadMaps(env.googleMapsKey)
      .then((g) => {
        if (cancelled || !box.current) return;
        map.current = new g.Map(box.current, { center: start, zoom: 17, disableDefaultUI: true, zoomControl: true, gestureHandling: 'greedy', clickableIcons: false });
        marker.current = new g.Marker({ map: map.current, position: start, draggable: true });
        marker.current.addListener('dragend', () => {
          const p = marker.current?.getPosition();
          if (p) changeRef.current({ lat: p.lat(), lng: p.lng() });
        });
        map.current.addListener('click', (e) => {
          if (!e.latLng) return;
          const p = { lat: e.latLng.lat(), lng: e.latLng.lng() };
          marker.current?.setPosition(p);
          changeRef.current(p);
        });
      })
      .catch((e: Error) => !cancelled && setFailed(e.message));
    return () => {
      cancelled = true;
    };
    // The map is built once; later moves go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const p = value ?? fallbackCenter;
    if (!p || !map.current || !marker.current) return;
    marker.current.setPosition(p);
    map.current.panTo(p);
  }, [value?.lat, value?.lng, fallbackCenter?.lat, fallbackCenter?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!env.googleMapsKey) return null;
  if (failed) return <p className="text-danger text-sm">{failed}</p>;
  return <div ref={box} role="application" aria-label="Map: drag the pin or tap to place it" className={className ?? 'rounded-card bg-subtle h-64 w-full overflow-hidden'} />;
}
