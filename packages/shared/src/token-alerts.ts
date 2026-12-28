import { z } from 'zod';
import { RADII_KM } from './browse.js';

/**
 * "Tell me when one starts" (U-41): on Book a token, when no shop within the
 * chosen distance takes tokens, a logged-in customer asks to be told, once,
 * when one does. One alert per person: asking for another place or distance
 * replaces it. The worker looks every hour.
 */
export const TOKEN_ALERT_LIMITS = {
  /** One that hasn't gone out by then is dropped, and its place with it. */
  KEEP_DAYS: 90,
  /** The place is kept to this many decimals of a degree (about 100 m), never the exact point. */
  PLACE_DECIMALS: 3,
  /** Looking from this near the alert's place (about 1 km) still counts as the same place. */
  SAME_PLACE_DEGREES: 0.01,
} as const;

/** Reading, switching on and off, per person per minute. */
export const TOKEN_ALERT_RATE_LIMIT = { limit: 60, windowSeconds: 60 } as const;

/** Body of PUT and query of GET /me/token-alert: the place and distance being looked at. */
export const tokenAlertPlaceSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().refine((r) => (RADII_KM as readonly number[]).includes(r), {
    message: 'Radius must be 1, 3, 5, 10, 20, 30 or 50 km',
  }),
});
export type TokenAlertPlace = z.output<typeof tokenAlertPlaceSchema>;

/** `on`: the caller is waiting for this place and distance. The kept place is never sent back. */
export const tokenAlertStateSchema = z.object({ on: z.boolean() });
export type TokenAlertState = z.infer<typeof tokenAlertStateSchema>;
