import { z } from 'zod';
import { OfferKind } from './catalog.js';
import { moderationReportSchema, ReportReason } from './moderation.js';
import { mediaSchema } from './shops.js';

/**
 * A shop's posts in the admin panel (A-05, A-11; 28 Dec 2026): everything of
 * the shop customers can see or saw, with its open reports, so a manager can
 * suspend or remove one post without touching the shop. Reports never do it by
 * themselves (rule 8).
 */
export const SHOP_POST_TYPES = ['offer', 'item', 'banner', 'event', 'video'] as const;
export type ShopPostType = (typeof SHOP_POST_TYPES)[number];

/** What the list can show: one kind, or `reported`, the posts of every kind with open reports. */
export const SHOP_POST_VIEWS = [...SHOP_POST_TYPES, 'reported'] as const;
export type ShopPostView = (typeof SHOP_POST_VIEWS)[number];

export const ShopPostState = {
  LIVE: 'live',
  /** Published, starts later. */
  SCHEDULED: 'scheduled',
  /** Off, by the shop itself or because its package ended. */
  PAUSED: 'paused',
  /** An item or video the shop hid itself. */
  HIDDEN: 'hidden',
  /** Taken down by Adsapp until a manager restores it; the shop can't bring it back. */
  SUSPENDED: 'suspended',
  /** Taken down by Adsapp for good. */
  REMOVED: 'removed',
  ENDED: 'ended',
  /** A video YouTube no longer shows. */
  UNAVAILABLE: 'unavailable',
} as const;
export type ShopPostState = (typeof ShopPostState)[keyof typeof ShopPostState];

export const SHOP_POST_ACTIONS = ['dismiss', 'suspend', 'restore', 'remove'] as const;
export type ShopPostAction = (typeof SHOP_POST_ACTIONS)[number];

export const SHOP_POSTS_PAGE_SIZE = 20;

/** GET /admin/shops/:id/posts */
export const adminShopPostQuerySchema = z.object({
  type: z.enum(SHOP_POST_VIEWS).default('offer'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type AdminShopPostQuery = z.input<typeof adminShopPostQuerySchema>;

export const adminShopPostSchema = z.object({
  id: z.string(),
  type: z.enum(SHOP_POST_TYPES),
  /** Offers: `coupon` = a coupon-only post (it has no photos). */
  kind: z.enum(OfferKind).nullable(),
  /** The offer's, item's, event's or video's name; for a banner the offer it opens (null = the shop page). */
  title: z.string().nullable(),
  text: z.string().nullable(),
  photos: z.array(mediaSchema),
  /** Videos: YouTube's picture and the id to watch it. */
  thumbnailUrl: z.string().nullable(),
  youtubeId: z.string().nullable(),
  /** Offers: "20% off". */
  discountLabel: z.string().nullable(),
  /** Items, in paise. */
  price: z.number().int().nullable(),
  offerPrice: z.number().int().nullable(),
  state: z.enum(ShopPostState),
  /** Why Adsapp suspended or removed it. */
  stateReason: z.string().nullable(),
  /** When it shows (offers, banners); an event's own date is `from`. */
  from: z.iso.datetime().nullable(),
  to: z.iso.datetime().nullable(),
  /** Offers and events. */
  likeCount: z.number().int().nullable(),
  /** A video somebody else posted and tagged to this shop. */
  poster: z.object({ id: z.string(), name: z.string().nullable() }).nullable(),
  createdAt: z.iso.datetime(),
  openReports: z.number().int(),
  /** Different users with open reports. */
  reporters: z.number().int(),
  reasons: z.array(z.object({ reason: z.enum(ReportReason), count: z.number().int() })),
  /** The newest open reports (an offer's include its coupon's). */
  reports: z.array(moderationReportSchema),
  /** Support asked for it to be taken down and nobody has decided yet. */
  requested: z.boolean(),
  /** What the caller can do now; for support `suspend` and `remove` only send a request. */
  actions: z.array(z.enum(SHOP_POST_ACTIONS)),
});
export type AdminShopPost = z.infer<typeof adminShopPostSchema>;

export const adminShopPostPageSchema = z.object({
  /** Most open reports first, then suspended posts, then what customers see now, then newest. */
  posts: z.array(adminShopPostSchema),
  /** Every kind, also the ones not on this page. */
  counts: z.array(
    z.object({
      type: z.enum(SHOP_POST_TYPES),
      posts: z.number().int(),
      /** Posts with open reports: the `reported` view has the sum of these. */
      reportedPosts: z.number().int(),
      openReports: z.number().int(),
    }),
  ),
  page: z.number().int(),
  hasMore: z.boolean(),
});
export type AdminShopPostPage = z.infer<typeof adminShopPostPageSchema>;
