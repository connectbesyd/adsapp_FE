import { z } from 'zod';
import { adminSearchSchema, closestFlag } from './admin-search.js';

/**
 * Paying creators their shares (CREATOR_EARNINGS; decided 28 Dec 2026): once a
 * month, by bank transfer, outside Adsapp. The super admin makes the transfer in
 * the bank, then records it here, so everybody sees what was paid and what is
 * still due. Adsapp never stores a creator's bank details.
 */
export const CREATOR_PAYOUTS = {
  /** Creators to pay, or past payouts, on one page of the admin list. */
  ADMIN_PAGE: 50,
  /** Payouts shown on the creator dashboard, newest first. */
  RECENT: 12,
  /** A payout can be written down this many days after the transfer. */
  MAX_AGE_DAYS: 90,
} as const;

/** What the creator sees. */
export const creatorPayoutSchema = z.object({
  id: z.string(),
  /** Paise. */
  amount: z.number().int(),
  /** The day of the bank transfer (India). */
  paidOn: z.iso.date(),
  /** The bank's reference (UTR), to find it in the bank statement. */
  reference: z.string(),
});
export type CreatorPayout = z.infer<typeof creatorPayoutSchema>;

const person = z.object({ id: z.string(), name: z.string().nullable() });

/** GET /admin/creator-payouts/due?q=&page= (managers and above): who has money waiting, the most first. */
export const creatorsDueSchema = z.object({
  items: z.array(
    z.object({
      creator: person.extend({
        channelHandle: z.string().nullable(),
        status: z.enum(['active', 'revoked', 'blocked', 'deleted']),
      }),
      earned: z.number().int(),
      paid: z.number().int(),
      /** Paise to pay now: earned minus paid. */
      due: z.number().int(),
      /** Not to pay yet: inside the refund window. */
      pending: z.number().int(),
      lastPaidOn: z.iso.date().nullable(),
    }),
  ),
  /** All creators with money due (with `q`: all that match it), not only this page. */
  creators: z.number().int(),
  totalDue: z.number().int(),
  hasMore: z.boolean(),
  closest: closestFlag,
});
export type CreatorsDue = z.infer<typeof creatorsDueSchema>;

export const creatorsDueQuerySchema = z.object({
  /** Creator name, channel or code. */
  q: adminSearchSchema,
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

/** GET /admin/creator-payouts?q=&creatorId=&cursor= (managers and above): transfers written down, newest first. */
export const adminPayoutQuerySchema = z.object({
  /** Creator name, channel or code, or the bank reference. */
  q: adminSearchSchema,
  creatorId: z.uuid().optional(),
  cursor: z.uuid().optional(),
});

export const adminPayoutSchema = creatorPayoutSchema.extend({
  creator: person,
  note: z.string().nullable(),
  recordedBy: person,
  createdAt: z.iso.datetime(),
  /** Set when it was written down by mistake; it then counts as not paid. */
  cancelled: z
    .object({ at: z.iso.datetime(), by: person.nullable(), reason: z.string() })
    .nullable(),
});
export type AdminPayout = z.infer<typeof adminPayoutSchema>;

export const adminPayoutPageSchema = z.object({
  items: z.array(adminPayoutSchema),
  nextCursor: z.string().nullable(),
  closest: closestFlag,
});
export type AdminPayoutPage = z.infer<typeof adminPayoutPageSchema>;

/** POST /admin/creator-payouts (super admin). */
export const recordPayoutSchema = z.object({
  creatorId: z.uuid(),
  /** Paise; at most what is due. */
  amount: z.number().int().positive('Enter the amount you sent').max(1_000_000_000),
  /** The day of the transfer: today or up to MAX_AGE_DAYS ago (checked by the server, India time). */
  paidOn: z.iso.date('Pick the day of the transfer'),
  reference: z
    .string()
    .trim()
    .min(4, 'Enter the bank reference (UTR)')
    .max(60)
    .regex(/^[A-Za-z0-9][A-Za-z0-9 /_-]*$/, 'Use letters, numbers, spaces, / - _ only'),
  note: z.string().trim().max(300).nullish(),
});
export type RecordPayoutInput = z.input<typeof recordPayoutSchema>;

/** POST /admin/creator-payouts/:id/cancel (super admin): it was written down by mistake. */
export const cancelPayoutSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});
export type CancelPayoutInput = z.input<typeof cancelPayoutSchema>;
