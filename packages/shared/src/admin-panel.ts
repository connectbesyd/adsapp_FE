import { z } from 'zod';
import { closestFlag } from './admin-search.js';
import { AppointmentStatus } from './appointments.js';
import { subscriptionSummarySchema } from './billing.js';
import { ShopStatus } from './enums.js';
import { insightMetricSchema } from './insights.js';
import { orderEventSchema, orderLineSchema, OrderStatus } from './orders.js';
import { pincodeSchema, placeRefSchema } from './places.js';
import { mediaSchema } from './shops.js';
import { PLAN_CODES } from './plans.js';

/**
 * Admin panel views (A-03 – A-05, A-10, A-12, A-13). Contacts are masked for
 * support (rule 13): "+91 98•••••210", "a•••@gmail.com".
 */

/** "+919876543210" → "+91 98•••••210". */
export function maskPhone(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/^\+91/, '');
  return `+91 ${digits.slice(0, 2)}•••••${digits.slice(-3)}`;
}

/** "asha.menon@gmail.com" → "a•••@gmail.com". */
export function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const [name, domain] = email.split('@');
  return `${(name ?? '').slice(0, 1)}•••@${domain ?? ''}`;
}

const page = {
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
};

// ─── Overview (A-03) ────────────────────────────────────────────────

export const adminOverviewSchema = z.object({
  /**
   * Everything so far (27 Dec 2026), for the overview's blue card. Optional: an API older than
   * the panel doesn't send it.
   */
  totals: z
    .object({
      /** Every shop, also those still setting up, paused or suspended. */
      shops: z.number().int(),
      /** Accounts that are not deleted. */
      customers: z.number().int(),
      owners: z.number().int(),
      /** Shops' staff logins (S-18). */
      staff: z.number().int(),
      /** Paise, all time: paid minus refunded, incl. GST. Not sent to support (28 Dec 2026). */
      revenue: z.number().int().optional(),
    })
    .optional(),
  shops: z.object({
    newLast7Days: z.number().int(),
    goingLive: z.number().int(),
    live: z.number().int(),
    paused: z.number().int(),
    suspended: z.number().int(),
  }),
  subscriptions: z.object({
    active: z.number().int(),
    paymentFailed: z.number().int(),
    expiringIn7Days: z.number().int(),
  }),
  /** This calendar month (India time), paid minus refunded, incl. GST. Not sent to support. */
  revenueThisMonth: z.number().int().optional(),
  ordersToday: z.number().int(),
  ordersWaiting: z.number().int(),
  couponsClaimedToday: z.number().int(),
  couponsRedeemedToday: z.number().int(),
  openTickets: z.number().int(),
  unassignedTickets: z.number().int(),
  openReports: z.number().int(),
  /** Requests the caller can decide (28 Dec 2026): all for the super admin, none for support. */
  pendingApprovals: z.number().int(),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

/**
 * GET /admin/overview/trends?range=7|30|90: the overview graphs. Daily values
 * (India days, today included so far), counted the same way as the tiles.
 */
export const adminTrendsSchema = z.object({
  range: z.number().int(),
  from: z.iso.date(),
  to: z.iso.date(),
  metrics: z.object({
    /** Paise by the day paid, incl. GST, minus refunds. Not sent to support. */
    revenue: insightMetricSchema.optional(),
    newShops: insightMetricSchema,
    /**
     * New customers and shop owners, and new staff logins (27 Dec 2026): the accounts `totals`
     * counts, by the day they were made. Optional: an API older than the panel doesn't send them.
     */
    newUsers: insightMetricSchema.optional(),
    newStaff: insightMetricSchema.optional(),
    orders: insightMetricSchema,
    couponsClaimed: insightMetricSchema,
    couponsRedeemed: insightMetricSchema,
  }),
});
export type AdminTrends = z.infer<typeof adminTrendsSchema>;

// ─── Shops (A-04, A-05) ─────────────────────────────────────────────

export const adminShopQuerySchema = z.object({
  /** Name, slug, owner phone or email, or the referral code typed at sign-up (exact, any case). */
  q: z.string().trim().min(1).max(100).optional(),
  /** `closed`: shops closed for good; they are not in `suspended`. */
  status: z.enum([...Object.values(ShopStatus), 'closed']).optional(),
  plan: z.enum(PLAN_CODES).optional(),
  pincode: pincodeSchema.optional(),
  /** District or state name, any case (e.g. "Ernakulam", "Kerala"). */
  district: z.string().trim().min(2).max(60).optional(),
  state: z.string().trim().min(2).max(60).optional(),
  /** Only shops whose pin is far from the other shops of their pincode (a typo or a wrong pin). */
  pincodeSuspect: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  categoryId: z.uuid().optional(),
  ...page,
});
export type AdminShopQuery = z.input<typeof adminShopQuerySchema>;

export const adminShopSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  status: z.enum(ShopStatus),
  statusReason: z.string().nullable(),
  /**
   * Closed for good (28 Dec 2026); `status` is `suspended` then and never changes again.
   * Optional: an API older than the panel doesn't send it.
   */
  closedAt: z.iso.datetime().nullable().optional(),
  planCode: z.enum(PLAN_CODES),
  place: placeRefSchema.nullable(),
  /** The pin is far from the other shops of this pincode: check the pin and pincode with the owner. */
  pincodeSuspect: z.boolean(),
  category: z.object({ id: z.string(), name: z.string() }).nullable(),
  owner: z.object({
    id: z.string(),
    name: z.string().nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
  }),
  signboardPhoto: mediaSchema.nullable(),
  location: z.object({ lat: z.number(), lng: z.number() }).nullable(),
  followerCount: z.number().int(),
  openReports: z.number().int(),
  publishedAt: z.iso.datetime().nullable(),
  /** Going live at (shops still waiting). */
  goLiveAt: z.iso.datetime().nullable(),
  wentLiveAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type AdminShopSummary = z.infer<typeof adminShopSummarySchema>;

export const adminShopPageSchema = z.object({
  shops: z.array(adminShopSummarySchema),
  nextCursor: z.string().nullable(),
  closest: closestFlag,
});
export type AdminShopPage = z.infer<typeof adminShopPageSchema>;

/** GET /admin/places: what the place filters suggest while someone types. */
export const adminPlacesQuerySchema = z.object({
  /** A district, state or locality, or the start of a PIN code. Empty: the districts with the most shops. */
  q: z.string().trim().max(60).optional(),
  /** Only districts (creators are filtered by their home district). */
  only: z.literal('district').optional(),
});
export type AdminPlacesQuery = z.output<typeof adminPlacesQuerySchema>;

export const adminPlaceSchema = z.object({
  kind: z.enum(['district', 'state', 'pincode']),
  /** The district, the state or the PIN code's locality. */
  name: z.string(),
  /** Null for a state, and for a PIN code that India Post's list doesn't have. */
  district: z.string().nullable(),
  state: z.string().nullable(),
  /** Only for `kind: 'pincode'`. */
  pincode: z.string().nullable(),
  /** Shops there, in any status. */
  shops: z.number().int(),
  /** Not what was typed, but spelled nearly like it. */
  close: z.boolean(),
});
export type AdminPlace = z.infer<typeof adminPlaceSchema>;

export const adminPlaceListSchema = z.object({ items: z.array(adminPlaceSchema) });
export type AdminPlaceList = z.infer<typeof adminPlaceListSchema>;

/**
 * A-04 query. Without `list` both lists come, first page each; with it only
 * that list, from `cursor` (the other list comes back empty).
 */
export const newShopsQuerySchema = z.object({
  list: z.enum(['waiting', 'recent']).optional(),
  ...page,
});
export type NewShopsQuery = z.input<typeof newShopsQuerySchema>;

/** A-04: waiting to go live (first), live in the last 7 days. */
export const newShopsSchema = z.object({
  waiting: z.array(adminShopSummarySchema),
  recent: z.array(adminShopSummarySchema),
  waitingNextCursor: z.string().nullable(),
  recentNextCursor: z.string().nullable(),
});
export type NewShops = z.infer<typeof newShopsSchema>;

export const adminShopDetailSchema = adminShopSummarySchema.extend({
  description: z.string().nullable(),
  addressLine: z.string().nullable(),
  landmark: z.string().nullable(),
  pincode: z.string().nullable(),
  whatsapp: z.string().nullable(),
  landline: z.string().nullable(),
  /** Referral code the owner typed when creating the shop; null = none. */
  referralCode: z.string().nullable(),
  photos: z.array(mediaSchema),
  deliveryAddonUntil: z.iso.datetime().nullable(),
  deliveryEnabled: z.boolean(),
  subscriptions: z.array(subscriptionSummarySchema),
  counts: z.object({
    liveOffers: z.number().int(),
    items: z.number().int(),
    staff: z.number().int(),
    ordersLast30Days: z.number().int(),
    redemptionsLast30Days: z.number().int(),
    reportsTotal: z.number().int(),
  }),
});
export type AdminShopDetail = z.infer<typeof adminShopDetailSchema>;

/** Pause or suspend needs a reason the owner sees. */
export const shopStatusActionSchema = z.object({ reason: z.string().trim().min(3).max(300) });
export type ShopStatusActionInput = z.input<typeof shopStatusActionSchema>;

export const shopRestoreSchema = z.object({ reason: z.string().trim().max(300).nullish() });
export type ShopRestoreInput = z.input<typeof shopRestoreSchema>;

/** Approve a shop during its go-live wait: a note for the team's log, not shown to the owner. */
export const shopApproveSchema = z.object({ reason: z.string().trim().max(300).nullish() });
export type ShopApproveInput = z.input<typeof shopApproveSchema>;

/** Edit a shop's text details on the owner's request (all admin roles; logged). */
export const adminShopEditSchema = z
  .object({
    name: z.string().trim().min(2, 'Type the shop’s name').max(80),
    description: z.string().trim().max(500).nullable(),
    addressLine: z.string().trim().max(200).nullable(),
    landmark: z.string().trim().max(100).nullable(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/, 'Type the 6-digit PIN code')
      .nullable(),
    categoryId: z.uuid('Pick a category'),
    landline: z
      .string()
      .trim()
      // The owner's rule (shopContactSchema); also keeps a masked number from being saved.
      .regex(/^\+?[0-9][0-9\s-]{5,18}$/, 'Enter a valid phone number')
      .nullable(),
  })
  .partial()
  .refine((e) => Object.keys(e).length > 0, { message: 'Nothing to change' });
export type AdminShopEditInput = z.input<typeof adminShopEditSchema>;

/**
 * Closing a shop for good (28 Dec 2026), on its owner's request. Unlike a
 * suspended shop it never comes back; afterwards the owner can delete their
 * account. What still stands in the way:
 *  - orders_on_the_way: orders being prepared or delivered; the shop finishes or cancels them;
 *  - refund_waiting: a refund of this shop waits for approval;
 *  - package_renews: a package that will be charged again. Only the super admin
 *    ends paid packages; others cancel it first (Subscriptions).
 */
export const SHOP_CLOSE_BLOCKERS = [
  'orders_on_the_way',
  'refund_waiting',
  'package_renews',
] as const;
export type ShopCloseBlocker = (typeof SHOP_CLOSE_BLOCKERS)[number];

export const shopCloseBlockersSchema = z.array(
  z.object({ code: z.enum(SHOP_CLOSE_BLOCKERS), count: z.number().int() }),
);

/** GET /admin/shops/:id/close: what closing it now would do. */
export const shopClosePreviewSchema = z.object({
  /** What to type to confirm (`shopCloseConfirmText`). */
  confirmText: z.string(),
  /** Empty: it can be closed. */
  blockers: shopCloseBlockersSchema,
  /** New orders that will be cancelled. */
  orders: z.number().int(),
  /** Upcoming appointment tokens that will be cancelled. */
  bookings: z.number().int(),
  /** Claimed coupons that stop working. */
  coupons: z.number().int(),
  offers: z.number().int(),
  staff: z.number().int(),
  /** The package that ends now, without a refund; null on Free. */
  package: z
    .object({ name: z.string(), until: z.iso.datetime().nullable(), renews: z.boolean() })
    .nullable(),
});
export type ShopClosePreview = z.infer<typeof shopClosePreviewSchema>;

/** Typed to close a shop; compared with `deleteConfirmMatches` (case and spaces don't matter). */
export function shopCloseConfirmText(shopName: string): string {
  return `close ${shopName.trim()}`.trim();
}

/** POST /admin/shops/:id/close */
export const shopCloseSchema = z.object({
  /** The owner sees it. */
  reason: z.string().trim().min(3).max(300),
  confirm: z.string().trim().min(1, 'Type the words shown to confirm').max(200),
});
export type ShopCloseInput = z.input<typeof shopCloseSchema>;

// ─── Users (A-12) ───────────────────────────────────────────────────

export const adminUserQuerySchema = z.object({
  /** Name, phone or email. */
  q: z.string().trim().min(1).max(100).optional(),
  role: z.enum(['user', 'owner', 'staff']).optional(),
  status: z.enum(['active', 'blocked', 'deleted']).optional(),
  ...page,
});
export type AdminUserQuery = z.input<typeof adminUserQuerySchema>;

export const adminUserSummarySchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  role: z.string(),
  status: z.enum(['active', 'blocked', 'deleted']),
  canReport: z.boolean(),
  shop: z.object({ id: z.string(), name: z.string() }).nullable(),
  lastLoginAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type AdminUserSummary = z.infer<typeof adminUserSummarySchema>;

export const adminUserPageSchema = z.object({
  users: z.array(adminUserSummarySchema),
  nextCursor: z.string().nullable(),
  closest: closestFlag,
});
export type AdminUserPage = z.infer<typeof adminUserPageSchema>;

export const adminUserDetailSchema = adminUserSummarySchema.extend({
  counts: z.object({
    orders: z.number().int(),
    coupons: z.number().int(),
    follows: z.number().int(),
    reports: z.number().int(),
  }),
  recentOrders: z.array(
    z.object({
      id: z.string(),
      number: z.number().int(),
      status: z.enum(OrderStatus),
      total: z.number().int(),
      shopName: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
  recentCoupons: z.array(
    z.object({
      claimId: z.string(),
      code: z.string(),
      status: z.string(),
      offerTitle: z.string(),
      shopName: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
  follows: z.array(z.object({ shopId: z.string(), name: z.string() })),
});
export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;

export const adminReasonSchema = z.object({ reason: z.string().trim().min(3).max(300) });
export type AdminReasonInput = z.input<typeof adminReasonSchema>;

export const reportOptionSchema = z.object({ allowed: z.boolean() });

// ─── Look-up (A-13) ─────────────────────────────────────────────────

export const lookupQuerySchema = z.object({
  /** An order number (#10234), a coupon code, a phone number or an id. */
  q: z.string().trim().min(1).max(64),
});
export type LookupQuery = z.input<typeof lookupQuerySchema>;

export const adminOrderSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  status: z.enum(OrderStatus),
  statusReason: z.string().nullable(),
  shop: z.object({ id: z.string(), name: z.string() }),
  customer: z.object({ id: z.string(), name: z.string().nullable(), phone: z.string().nullable() }),
  items: z.array(orderLineSchema),
  subtotal: z.number().int(),
  deliveryFee: z.number().int(),
  /** What the coupon took off, and its code (30 Dec 2026); 0 and null without one. */
  discount: z.number().int(),
  couponCode: z.string().nullable(),
  total: z.number().int(),
  area: z.string().nullable(),
  timeline: z.array(orderEventSchema),
  createdAt: z.iso.datetime(),
});
export type AdminOrder = z.infer<typeof adminOrderSchema>;

export const adminCouponClaimSchema = z.object({
  claimId: z.string(),
  code: z.string(),
  status: z.enum(['active', 'redeemed', 'expired']),
  offer: z.object({ id: z.string(), title: z.string() }),
  shop: z.object({ id: z.string(), name: z.string() }),
  customer: z.object({ id: z.string(), name: z.string().nullable(), phone: z.string().nullable() }),
  claimedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  redeemedAt: z.iso.datetime().nullable(),
  redeemedBy: z.string().nullable(),
  /** The online order it was used on, if it wasn't redeemed at the counter. */
  orderNumber: z.number().int().nullable(),
});
export type AdminCouponClaim = z.infer<typeof adminCouponClaimSchema>;

/**
 * A booked token (U-35), as the team sees it (28 Dec 2026). What the customer
 * wrote for the shop (age, gender, reason of the visit) is never sent: it can
 * be about their health.
 */
export const adminAppointmentSchema = z.object({
  id: z.string(),
  /** "#12", or "E1" for an extra walk-in. */
  token: z.string(),
  status: z.enum(AppointmentStatus),
  statusReason: z.string().nullable(),
  cancelledBy: z.string().nullable(),
  shop: z.object({ id: z.string(), name: z.string() }),
  /** The doctor, chair or bay. */
  queue: z.string(),
  /** `id` is null for a walk-in the shop added. */
  customer: z.object({
    id: z.string().nullable(),
    name: z.string(),
    phone: z.string().nullable(),
  }),
  walkIn: z.boolean(),
  /** The time the customer was told to come. */
  windowFrom: z.iso.datetime(),
  windowTo: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});
export type AdminAppointment = z.infer<typeof adminAppointmentSchema>;

export const lookupResultSchema = z.object({
  orders: z.array(adminOrderSchema),
  coupons: z.array(adminCouponClaimSchema),
  users: z.array(adminUserSummarySchema),
  /** Optional: an API older than the panel doesn't send it. */
  appointments: z.array(adminAppointmentSchema).optional(),
});
export type LookupResult = z.infer<typeof lookupResultSchema>;

// ─── Categories (A-10) ──────────────────────────────────────────────

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lower-case letters, digits and dashes')
  .max(60);

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: slug.optional(),
  /** Icon name from the web app's icon set. */
  icon: z.string().trim().max(40).nullish(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});
export type CategoryInput = z.input<typeof categoryInputSchema>;

export const adminCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  icon: z.string().nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  shopCount: z.number().int(),
});
export type AdminCategory = z.infer<typeof adminCategorySchema>;
