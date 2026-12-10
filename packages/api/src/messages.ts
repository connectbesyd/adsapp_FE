import { formatRupees } from '@adsapp/shared';
import { type ApiError, isApiError } from './errors';

/**
 * Default user-facing text for each server error code (PRD §6). Screens can
 * override a code where they have a better message or a specific action.
 * Codes without an entry fall back to the server's own message.
 */
type Formatter = (e: ApiError) => string;

const wait = (e: ApiError) => {
  const s = e.retryAfter;
  if (!s) return 'a little while';
  if (s < 90) return `${s} seconds`;
  const m = Math.ceil(s / 60);
  return m < 90 ? `${m} minutes` : `${Math.ceil(m / 60)} hours`;
};

const RESOURCE_NAMES: Record<string, string> = {
  offer: 'live offers',
  coupon: 'coupons',
  staff: 'staff logins',
  banner: 'banners',
  shop_video: 'shop videos',
};

const MESSAGES: Partial<Record<ApiError['code'], Formatter>> = {
  NETWORK: () => "Can't reach Adsapp. Check your connection and try again.",
  INTERNAL: () => 'Something went wrong on our side. Please try again.',
  VALIDATION_FAILED: () => 'Please fix the highlighted fields.',
  UNAUTHORIZED: () => 'Please log in to continue.',
  SESSION_EXPIRED: () => 'Your session ended. Please log in again.',
  FORBIDDEN: () => "You don't have access to this.",
  NOT_FOUND: () => "This isn't available any more.",
  RATE_LIMITED: (e) => `Too many tries. Try again in ${wait(e)}.`,
  ACCOUNT_BLOCKED: () => 'This account is blocked. Contact Adsapp support.',

  OTP_EXPIRED: () => 'That code has expired. Ask for a new one.',
  OTP_INVALID: (e) => {
    const left = e.detail<number>('attemptsLeft');
    return left != null
      ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.`
      : 'Wrong code. Check it and try again.';
  },
  OTP_TOO_MANY_ATTEMPTS: () => 'Too many wrong codes. Ask for a new one.',
  OTP_LOCKED: (e) => `Too many wrong codes. Try again in ${wait(e)}, or use the other option.`,
  WHATSAPP_UNAVAILABLE: () =>
    "We can't send WhatsApp messages right now. Try again in a few minutes.",
  GOOGLE_UNAVAILABLE: () => 'Google sign-in is not available right now.',
  GOOGLE_TOKEN_INVALID: () => 'Google sign-in failed. Please try again.',
  ALREADY_REGISTERED: () => 'This is already registered on Adsapp. Log in instead.',
  EMAIL_IN_USE: () => 'This email belongs to another Adsapp account.',
  PHONE_IN_USE: () => 'This number belongs to another Adsapp account.',
  SIGNUP_EXPIRED: () => 'Sign-up timed out. Start again with your phone number.',
  OTP_LOGIN_REQUIRED: () => 'Shop accounts log in with a phone or email code.',
  ADMIN_LOGIN_REQUIRED: () => 'Admin accounts log in through the admin panel.',
  INVALID_CREDENTIALS: () => 'Wrong login ID or password.',
  ACCOUNT_LOCKED: (e) => `Too many wrong passwords. Try again in ${wait(e)}.`,
  STAFF_DISABLED: () => "This staff login is paused because the shop's plan has no staff logins.",

  SHOP_NOT_SET_UP: () => 'Finish setting up your shop first.',
  SHOP_ALREADY_EXISTS: () => 'You already have a shop on Adsapp.',
  OUTSIDE_SERVICE_AREA: () =>
    "Adsapp isn't available at this location yet. Move the pin inside a service area.",
  SHOP_INCOMPLETE: () => 'A few details are still missing before you can publish.',
  SHOP_ALREADY_PUBLISHED: () => 'Your shop is already published.',
  SHOP_SUSPENDED: () => 'Your shop is suspended. Contact support to appeal.',
  CATEGORY_INVALID: () => 'Pick a category from the list.',
  // not_image / too_small / too_large: the server says exactly what is wrong with the picture.
  MEDIA_INVALID: (e) =>
    ['not_image', 'too_small', 'too_large'].includes(e.detail<string>('reason') ?? '')
      ? e.message
      : "That photo didn't upload properly. Please add it again.",
  MEDIA_NOT_READY: () => "We couldn't prepare this photo right now. Please try again.",

  PLAN_LIMIT_REACHED: (e) => {
    const limit = e.detail<number>('limit');
    const plan = e.detail<string>('plan');
    const resource = RESOURCE_NAMES[e.detail<string>('resource') ?? ''] ?? 'of these';
    return limit != null && plan
      ? `Your ${plan[0]!.toUpperCase()}${plan.slice(1)} plan allows ${limit} ${resource}. Upgrade to add more.`
      : 'Your plan limit is reached. Upgrade to add more.';
  },
  ITEMS_NEED_ORDERS: (e) => {
    const reason = e.detail<string>('reason');
    if (reason === 'delivery_off') return 'Switch delivery on to add or edit store items.';
    if (reason === 'plan') return "Your plan can't take orders. Contact support.";
    return 'Store items need the Delivery add-on.';
  },
  OFFER_LOCKED: () =>
    'Someone already claimed this coupon, so the discount, terms and dates are locked.',
  OFFER_STATE_INVALID: () => "That can't be done to this offer in its current state.",
  CONTENT_REMOVED: () => 'Adsapp removed this. It can’t be switched on again.',
  COUPON_UNAVAILABLE: () => "This coupon can't be claimed right now.",
  COUPON_SOLD_OUT: () => 'All coupons have been claimed.',
  ALREADY_CLAIMED: () => 'You already have this coupon. Find it in your wallet.',
  OWN_SHOP_COUPON: () => "You can't claim your own shop's coupons.",
  ALREADY_REDEEMED: () => 'This coupon was already redeemed.',
  NOT_YOUR_COUPON: () => "This code isn't a coupon from your shop.",
  COUPON_EXPIRED: () => 'This coupon has expired.',
  DELIVERY_ADDON_REQUIRED: () => 'Delivery settings open once you buy the Delivery add-on.',

  LOCATION_LIMIT_REACHED: () => 'You can save up to 10 locations. Delete one to add another.',
  ACCOUNT_DELETE_BLOCKED: () =>
    "You can't delete your account while you have a shop. Contact support.",
  CONTACT_MISSING: () => 'Add a phone number or email first.',
  STAFF_USERNAME_TAKEN: () => 'That username is taken in your shop. Try another.',
  ROLE_NOT_ALLOWED: () => "Your role can't manage this account.",
  SETUP_LINK_INVALID: () => 'This link has expired or was already used. Ask for a new one.',

  PAYMENTS_UNAVAILABLE: () => 'Online payment isn’t set up yet. Contact support to upgrade.',
  PAYMENT_INVALID: () => "We couldn't confirm that payment. You haven't been charged twice.",
  ALREADY_SUBSCRIBED: () => 'You already have this.',
  PLAN_UNAVAILABLE: () => "This plan can't be bought right now.",
  ADDON_NEEDS_PLAN: () => "Your plan can't buy the Delivery add-on.",
  NO_SUBSCRIPTION: () => 'There is nothing to cancel.',
  REFUND_INVALID: () => 'That refund amount is more than what is left of the payment.',

  ORDERS_UNAVAILABLE: () => "This shop isn't taking orders right now.",
  NOT_DELIVERING_NOW: () => "This shop isn't delivering right now. Try during its delivery hours.",
  OUTSIDE_DELIVERY_AREA: (e) => {
    const d = e.detail<number>('distanceM');
    const r = e.detail<number>('radiusM');
    return d != null && r != null
      ? `This address is ${(d / 1000).toFixed(1)} km away; the shop delivers up to ${(r / 1000).toFixed(1)} km.`
      : "This address is outside the shop's delivery area.";
  },
  BELOW_MIN_ORDER: (e) => {
    const min = e.detail<number>('minOrderValue');
    return min != null
      ? `The minimum order is ₹${formatRupees(min)}.`
      : 'Your order is below the minimum.';
  },
  ITEM_UNAVAILABLE: () => 'Some items are no longer available. We removed them from your cart.',
  PRICE_CHANGED: () => 'Prices changed since you opened the cart. Check the new total.',
  ADDRESS_INCOMPLETE: () => 'Add the address line and area to this location first.',
  PHONE_REQUIRED: () => 'Add a phone number so the shop can call you.',
  OWN_SHOP_ORDER: () => "You can't order from your own shop.",
  ORDER_STATE_INVALID: () => 'This order has already moved on. Refreshing it.',

  ALREADY_REPORTED: () => 'You already reported this recently. Our team is checking it.',
  REPORTING_DISABLED: () => "You can't send reports any more.",
  APPROVAL_DECIDED: () => 'This request was already decided.',
};

/** User-facing text for any error thrown by the API client (or anything else). */
export function errorMessage(error: unknown): string {
  if (isApiError(error)) {
    const fmt = MESSAGES[error.code];
    return fmt ? fmt(error) : error.message;
  }
  return 'Something went wrong. Please try again.';
}
