'use client';

import { inPhoneApp } from '@adsapp/api';
import { Capacitor } from '@capacitor/core';
import { useSyncExternalStore } from 'react';

/**
 * The native app shell (apps/mobile) loads this web app in a WebView and
 * injects the Capacitor bridge. Everything here is a no-op on the web, and
 * plugins are imported lazily so browsers never download them.
 */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

const noSubscribe = () => () => {};

/** For rendering: false during SSR and hydration, so there is no mismatch. */
export function useIsNativeApp(): boolean {
  return useSyncExternalStore(noSubscribe, isNativeApp, () => false);
}

/**
 * Whether this screen may show prices, packages and paying for them or for an event post. Never
 * in the phone apps (decided 29 Dec 2026): Apple and Google don't allow selling these with
 * Razorpay there, nor a button or link to the website for it (Apple: not even words). The API
 * refuses such payments from the app too (APP_PURCHASES_OFF). Shop owners get the link by email
 * and WhatsApp instead (backend docs/PAYMENT-LINKS.md).
 */
export function useCanBuy(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => !isNativeApp() && !inPhoneApp(),
    () => true,
  );
}

/** A plugin is in this build of the app (e.g. push only once Firebase is set up). */
export function hasNativePlugin(name: string): boolean {
  return isNativeApp() && Capacitor.isPluginAvailable(name);
}

const isCancel = (e: unknown) => /cancel/i.test((e as Error)?.message ?? '');

/** GPS through the OS permission prompt. Same errors as the browser version. */
export async function nativePosition(): Promise<{ lat: number; lng: number; accuracy: number }> {
  const { Geolocation } = await import('@capacitor/geolocation');
  const denied = new Error('Location is blocked. Search for your area instead.');
  let perm = await Geolocation.checkPermissions().catch(() => null);
  if (perm && perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
    perm = await Geolocation.requestPermissions({
      permissions: ['location', 'coarseLocation'],
    }).catch(() => null);
    if (perm && perm.location !== 'granted' && perm.coarseLocation !== 'granted') throw denied;
  }
  try {
    const p = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10_000,
      maximumAge: 60_000,
    });
    return { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
  } catch {
    throw new Error(
      "We couldn't find your location. Turn on location and try again, or search for your area.",
    );
  }
}

/** The OS share sheet. Resolves false if the user closed it. */
export async function nativeShare(data: {
  title: string;
  text: string;
  url: string;
}): Promise<boolean> {
  const { Share } = await import('@capacitor/share');
  try {
    await Share.share({ ...data, dialogTitle: 'Share' });
    return true;
  } catch (e) {
    if (isCancel(e)) return false;
    throw e;
  }
}

/**
 * Google's code scanner (ML Kit): a full-screen camera owned by Play
 * services, so the app needs no camera permission for it. Resolves null if
 * the user backed out.
 */
export async function nativeScanQr(): Promise<string | null> {
  const { BarcodeScanner, BarcodeFormat } = await import('@capacitor-mlkit/barcode-scanning');
  const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
  if (!available) {
    await BarcodeScanner.installGoogleBarcodeScannerModule();
    throw new Error(
      'The scanner is being set up on this phone. Try again in a minute, or type the code.',
    );
  }
  try {
    const { barcodes } = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
    return barcodes[0]?.rawValue ?? null;
  } catch (e) {
    if (isCancel(e)) return null;
    throw e;
  }
}
