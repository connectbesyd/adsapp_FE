import { z } from 'zod';

/**
 * Partner CRM link (plan audit-plan/CRM-WEBHOOKS-PLAN-2026-12-19.md, decided
 * 19 Dec 2026). Adsapp tells a separate partner CRM about shops and
 * subscription payments by signed webhooks, with a catch-up API for anything
 * it missed. The CRM puts each shop under the partner who owns its district
 * and works out the partner's commission itself.
 */
export const CRM = {
  /** Retry delays after a failed send, in seconds: 1 min, 5 min, 30 min, 2 h, 6 h, 12 h, 24 h. */
  RETRY_DELAYS_S: [60, 300, 1_800, 7_200, 21_600, 43_200, 86_400],
  /** One send times out after this. */
  SEND_TIMEOUT_MS: 10_000,
  /** Sends at once per worker. */
  CONCURRENCY: 5,
  /** The CRM refuses signatures older than this (replays). */
  SIGNATURE_MAX_AGE_S: 300,
  /** Event rows are deleted after this many days (maintenance job). */
  KEEP_DAYS: 90,
  /**
   * The catch-up API leaves out events younger than this, so a transaction
   * that took a lower `seq` but committed later is never skipped by a cursor.
   */
  CATCH_UP_LAG_S: 60,
  /** Catch-up page size: default and most. */
  PAGE_DEFAULT: 100,
  PAGE_MAX: 500,
  /** Catch-up API calls per minute per IP. */
  API_RATE_PER_MINUTE: 120,
  /** Admin list page size. */
  ADMIN_PAGE: 50,
} as const;

export const CRM_EVENT_TYPES = [
  'shop.created',
  'shop.updated',
  'subscription.paid',
  'payment.refunded',
] as const;
export type CrmEventType = (typeof CRM_EVENT_TYPES)[number];

export const CRM_EVENT_STATUSES = ['pending', 'delivered', 'failed'] as const;
export type CrmEventStatus = (typeof CRM_EVENT_STATUSES)[number];

/** What a `shop.updated` says changed. */
export const CRM_SHOP_CHANGES = [
  'name',
  'category',
  'location',
  'contact',
  'status',
  'owner',
] as const;
export type CrmShopChange = (typeof CRM_SHOP_CHANGES)[number];

/** Headers of every webhook request. */
export const CRM_HEADERS = {
  EVENT_ID: 'X-Adsapp-Event-Id',
  TIMESTAMP: 'X-Adsapp-Timestamp',
  SIGNATURE: 'X-Adsapp-Signature',
} as const;

const iso = z.iso.datetime();

/** The shop as it is now: sent with every event, so the CRM never needs a second call. */
export const crmShopSchema = z.object({
  /** The shop code: never changes (the same UUID the shop QR links to). */
  id: z.uuid(),
  /** Goes up with every event about this shop; ignore a snapshot older than one you have. */
  version: z.number().int(),
  name: z.string(),
  slug: z.string(),
  category: z.string().nullable(),
  status: z.enum(['setting_up', 'going_live', 'live', 'paused', 'suspended']),
  /** The code typed when the shop was created, or null. */
  referralCode: z.string().nullable(),
  createdAt: iso,
  location: z
    .object({
      lat: z.number(),
      lng: z.number(),
      addressLine: z.string().nullable(),
      landmark: z.string().nullable(),
      pincode: z.string(),
      /** India Post locality name of the pincode. */
      place: z.string().nullable(),
      /** As spelled in India Post's pincode table. */
      district: z.string().nullable(),
      state: z.string().nullable(),
    })
    .nullable(),
  contact: z.object({ whatsapp: z.string().nullable(), landline: z.string().nullable() }),
  owner: z.object({
    name: z.string().nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
  }),
  /** The package whose limits apply now; null = Free. */
  package: z.object({ code: z.string(), name: z.string() }).nullable(),
});
export type CrmShop = z.infer<typeof crmShopSchema>;

/** A subscription payment. Money in paise (integers), incl. GST unless named otherwise. */
export const crmPaymentSchema = z.object({
  id: z.uuid(),
  razorpayPaymentId: z.string().nullable(),
  amount: z.number().int(),
  gstAmount: z.number().int(),
  amountExGst: z.number().int(),
  periodStart: iso.nullable(),
  periodEnd: iso.nullable(),
  paidAt: iso.nullable(),
  /** The shop's first paid subscription payment ever. */
  isFirstPayment: z.boolean(),
  /** `payment.refunded` only: the total refunded so far (paise). */
  refundedAmount: z.number().int().optional(),
});
export type CrmPayment = z.infer<typeof crmPaymentSchema>;

/** The body of a webhook, and of each event in the catch-up API. */
export const crmEventBodySchema = z.object({
  id: z.uuid(),
  type: z.enum(CRM_EVENT_TYPES),
  occurredAt: iso,
  shop: crmShopSchema,
  /** `shop.updated` only. */
  changed: z.array(z.enum(CRM_SHOP_CHANGES)).optional(),
  /** `subscription.paid` and `payment.refunded` only. */
  payment: crmPaymentSchema.optional(),
});
export type CrmEventBody = z.infer<typeof crmEventBodySchema>;

/** Sequence numbers are 64-bit: sent as digit strings. */
const seqSchema = z.string().regex(/^\d{1,19}$/);

export const crmCatchUpQuerySchema = z.object({
  /** The last `seq` the CRM has processed; 0 or absent = from the start. */
  after: seqSchema.default('0'),
  limit: z.coerce.number().int().min(1).max(CRM.PAGE_MAX).default(CRM.PAGE_DEFAULT),
});

export const crmCatchUpSchema = z.object({
  events: z.array(z.object({ seq: seqSchema, event: crmEventBodySchema })),
  /** Pass as `after` next time (the same value when there was nothing new). */
  nextAfter: seqSchema,
  hasMore: z.boolean(),
});
export type CrmCatchUp = z.infer<typeof crmCatchUpSchema>;

export const crmShopResponseSchema = z.object({ shop: crmShopSchema });

// Admin panel

export const adminCrmEventsQuerySchema = z.object({
  status: z.enum(CRM_EVENT_STATUSES).default('failed'),
  page: z.coerce.number().int().min(1).max(1_000).default(1),
});

export const adminCrmEventSchema = z.object({
  id: z.uuid(),
  seq: seqSchema,
  type: z.enum(CRM_EVENT_TYPES),
  shopId: z.uuid(),
  shopName: z.string().nullable(),
  status: z.enum(CRM_EVENT_STATUSES),
  attempts: z.number().int(),
  lastError: z.string().nullable(),
  nextAttemptAt: iso.nullable(),
  deliveredAt: iso.nullable(),
  createdAt: iso,
});
export type AdminCrmEvent = z.infer<typeof adminCrmEventSchema>;

export const adminCrmEventListSchema = z.object({
  events: z.array(adminCrmEventSchema),
  /** Whether the link is switched on (CRM_ENABLED). */
  enabled: z.boolean(),
  hasMore: z.boolean(),
});
export type AdminCrmEventList = z.infer<typeof adminCrmEventListSchema>;
