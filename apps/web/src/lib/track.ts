'use client';

import { type ClientEventType } from '@adsapp/shared';
import { userApi } from './api';

const KEY = 'adsapp.device';

/** A random id for guests so a visit counts once per day (S-14). Not personal data. */
function deviceId(): string {
  let id = window.localStorage.getItem(KEY);
  if (!id) {
    // getRandomValues, not randomUUID: randomUUID needs https, and the app is
    // also opened over plain http on the local network in development.
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    window.localStorage.setItem(KEY, id);
  }
  return id;
}

/**
 * Insights events from the browser only (PRD §2.3): shop visit, offer view,
 * coupon tap, item tap. Fire and forget — the API always answers 204 and
 * drops bad or excess events itself.
 */
export function track(type: ClientEventType, shopId: string, refId?: string): void {
  if (typeof window === 'undefined') return;
  void userApi.post('/track', { type, shopId, refId: refId ?? null, deviceId: deviceId() }).catch(() => undefined);
}

/** A local event's page was opened (the poster's event insights). Fire and forget, like `track`. */
export function trackEventView(eventId: string): void {
  if (typeof window === 'undefined') return;
  void userApi.post('/track/event', { eventId, deviceId: deviceId() }).catch(() => undefined);
}
