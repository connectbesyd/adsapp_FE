import { z } from 'zod';

/**
 * "Remind me when it opens" (U-40): on a closed shop's page a logged-in
 * customer asks to be told, once, when the shop next opens. The worker looks
 * every 5 minutes for shops that are open now, so hours the owner changes
 * meanwhile count at once. The shop is never told who asked.
 */
export const OPEN_REMINDER_LIMITS = {
  /** Reminders one person can be waiting for; past it `OPEN_REMINDER_LIMIT_REACHED`. */
  MAX_WAITING: 50,
  /** One that hasn't gone out by then (the shop was paused or has no open days any more) is dropped. */
  KEEP_DAYS: 14,
} as const;

/** Switching reminders on and off, per person per minute. */
export const OPEN_REMINDER_RATE_LIMIT = { limit: 30, windowSeconds: 60 } as const;

/** Why `OPEN_REMINDER_UNAVAILABLE`: the shop is open now, or has no opening hours at all. */
export const OPEN_REMINDER_REFUSALS = ['open_now', 'no_hours'] as const;
export type OpenReminderRefusal = (typeof OPEN_REMINDER_REFUSALS)[number];

/** Answer of PUT and DELETE /shops/:shopId/open-reminder. */
export const openReminderStateSchema = z.object({ on: z.boolean() });
export type OpenReminderState = z.infer<typeof openReminderStateSchema>;
