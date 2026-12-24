'use client';

import { DEFAULT_RADIUS_KM, RADII_KM } from '@adsapp/shared';
import { useSyncExternalStore } from 'react';
import { isNativeApp, nativePosition } from './native';

/**
 * The browsing location (U-02, U-03). Kept on this device only and sent as
 * lat/lng with each browse request; the server never stores a guest's
 * location (backend rule 1).
 */
export type Radius = (typeof RADII_KM)[number];

export interface BrowseLocation {
  lat: number;
  lng: number;
  /** "Palazhi, Kozhikode", "Home", "Near Edapally, Ernakulam", "Current location". */
  label: string;
  source: 'gps' | 'search' | 'pin' | 'saved';
}

export interface LocationState {
  location: BrowseLocation | null;
  radiusKm: Radius;
}

/** Development shortcut only: the seeded pilot area (backend seed), for laptops without GPS. */
export const DEV_PILOT = { lat: 10.0159, lng: 76.3419, label: 'Kakkanad, Kochi' } as const;

const KEY = 'adsapp.location';
const listeners = new Set<() => void>();
const DEFAULT: LocationState = { location: null, radiusKm: DEFAULT_RADIUS_KM as Radius };
let cache: LocationState | null = null;

function read(): LocationState {
  if (cache) return cache;
  if (typeof window === 'undefined') return DEFAULT;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<LocationState> | null;
    const radiusKm = (RADII_KM as readonly number[]).includes(raw?.radiusKm ?? -1)
      ? (raw!.radiusKm as Radius)
      : DEFAULT.radiusKm;
    const loc = raw?.location;
    const valid =
      loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng) && typeof loc.label === 'string';
    cache = { location: valid ? loc : null, radiusKm };
  } catch {
    cache = DEFAULT;
  }
  return cache;
}

function write(next: LocationState) {
  cache = next;
  window.localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export const locationStore = {
  get: read,
  setLocation: (location: BrowseLocation) => write({ ...read(), location }),
  /** Names a GPS point once its name arrives, unless another location was chosen meanwhile. */
  nameGps: (at: { lat: number; lng: number }, label: string) => {
    const { location } = read();
    if (location?.source !== 'gps' || location.lat !== at.lat || location.lng !== at.lng) return;
    write({ ...read(), location: { ...location, label } });
  },
  setRadius: (radiusKm: Radius) => write({ ...read(), radiusKm }),
  /**
   * On logout: a place picked from the account's saved locations ("Home" and
   * its pin) is personal, so it goes; a GPS, searched or pinned place stays
   * on the device like a guest's (rule 1).
   */
  forgetSavedPlace: () => {
    if (read().location?.source === 'saved') write({ ...read(), location: null });
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** `ready` is false during SSR and the first client render. */
export function useBrowseLocation(): LocationState & { ready: boolean } {
  const state = useSyncExternalStore(locationStore.subscribe, read, () => DEFAULT);
  const ready = useSyncExternalStore(
    locationStore.subscribe,
    () => true,
    () => false,
  );
  return { ...state, ready };
}

/** GPS as a promise (U-02): the app's native prompt, else the browser's. `accuracy` is metres (a UX hint only). */
export function currentPosition(): Promise<{ lat: number; lng: number; accuracy: number }> {
  if (isNativeApp()) return nativePosition();
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('This browser has no location access.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) =>
        reject(
          new Error(
            e.code === e.PERMISSION_DENIED
              ? 'Location is blocked. Search for your area instead.'
              : "We couldn't find your location. Search for your area instead.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
