import { formatRupees, type OrderCouponProblem } from '@adsapp/shared';
import { type ApiError, isApiError } from './errors';
import { inPhoneApp } from './phone-app';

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
  appointment_queue: 'appointment queues (doctors, chairs or counters)',
  item: 'items',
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
    "We can't send WhatsApp codes right now. Try again in a few minutes.",
  GOOGLE_UNAVAILABLE: () => 'Google sign-in is not available right now.',
  GOOGLE_TOKEN_INVALID: () => 'Google sign-in failed. Please try again.',
  ALREADY_REGISTERED: () => 'This is already registered on Adsapp. Log in instead.',
  EMAIL_IN_USE: () => 'This email belongs to another Adsapp account.',
  PHONE_IN_USE: () => 'This number belongs to another Adsapp account.',
  SIGNUP_EXPIRED: () => 'Sign-up timed out. Start again with your phone number.',
  OTP_LOGIN_REQUIRED: () => 'Shop accounts log in with a phone or email code.',
  PHONE_NOT_VERIFIED: () =>
    'Verify your mobile number first. We send a code on WhatsApp.',
  EMAIL_NOT_VERIFIED: () => 'Verify your email first. We send a code to it.',
  ADMIN_LOGIN_REQUIRED: () => 'Admin accounts log in through the admin panel.',
  INVALID_CREDENTIALS: () => 'Wrong login ID or password.',
  ACCOUNT_LOCKED: (e) => `Too many wrong passwords. Try again in ${wait(e)}.`,
  STAFF_DISABLED: () => "This staff login is paused because the shop's plan has no staff logins.",

  SHOP_NOT_SET_UP: () => 'Finish setting up your shop first.',
  SHOP_ALREADY_EXISTS: () => 'You already have a shop on Adsapp.',
  OUTSIDE_SERVICE_AREA: () => 'This place is outside India. Choose a place in India.',
  PIN_FAR_FROM_PINCODE: () =>
    "Your shop's pin is far from its PIN code. Check both.",
  SHOP_INCOMPLETE: () => 'A few details are still missing before you can publish.',
  SHOP_ALREADY_PUBLISHED: () => 'Your shop is already published.',
  SHOP_SUSPENDED: () => 'Your shop is suspended. Contact support to appeal.',
  SHOP_CLOSED: () => 'This shop is closed for good. Nothing about it can change any more.',
  SHOP_CLOSE_BLOCKED: () => "This shop can't be closed yet. Look at what has to be done first.",
  CATEGORY_INVALID: () => 'Pick a category from the list.',
  // not_image / too_small / too_large: the server says exactly what is wrong with the picture.
  MEDIA_INVALID: (e) =>
    ['not_image', 'too_small', 'too_large'].includes(e.detail<string>('reason') ?? '')
      ? e.message
      : "That photo didn't upload properly. Please add it again.",
  MEDIA_NOT_READY: () => "We couldn't prepare this photo right now. Please try again.",

  PLAN_LIMIT_REACHED: (e) => {
    const limit = e.detail<number>('limit');
    const resource = RESOURCE_NAMES[e.detail<string>('resource') ?? ''] ?? 'of these';
    const reached =
      limit != null ? `Your package allows ${limit} ${resource}.` : 'Your package limit is reached.';
    // The phone app may not suggest buying (Apple and Google rules).
    return inPhoneApp() ? reached : `${reached} Choose a bigger package to add more.`;
  },
  ITEMS_NEED_ORDERS: (e) => {
    const reason = e.detail<string>('reason');
    if (reason === 'delivery_off') return 'Switch delivery on to add or edit store items.';
    return inPhoneApp()
      ? "Store items aren't in your package."
      : 'Store items need a package with Delivery.';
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
  DELIVERY_ADDON_REQUIRED: () =>
    inPhoneApp()
      ? "Delivery isn't in your package."
      : 'Delivery settings open with a package that includes Delivery.',

  LOCATION_LIMIT_REACHED: () => 'You can save up to 10 locations. Delete one to add another.',
  SAVE_LIMIT_REACHED: (e) => {
    const limit = e.detail<number>('limit') ?? 500;
    const what = e.detail<string>('kind') === 'shop' ? 'shops' : 'offers';
    return `You can save up to ${limit} ${what}. Remove some from Saved to save more.`;
  },
  OPEN_REMINDER_UNAVAILABLE: (e) =>
    e.detail<string>('reason') === 'open_now'
      ? 'This shop is open now.'
      : "This shop has no opening hours, so we can't remind you.",
  OPEN_REMINDER_LIMIT_REACHED: (e) =>
    `You can wait for up to ${e.detail<number>('limit') ?? 50} shops to open. Turn some reminders off first.`,
  ACCOUNT_DELETE_BLOCKED: () =>
    'The shop has to be closed for good first. Adsapp support can do that.',
  CONTACT_MISSING: () => 'Add a phone number or email first.',
  STAFF_USERNAME_TAKEN: () => 'That username is taken in your shop. Try another.',
  ROLE_NOT_ALLOWED: () => "Your role can't manage this account.",
  SETUP_LINK_INVALID: () => 'This link has expired or was already used. Ask for a new one.',

  APP_PURCHASES_OFF: () => "This isn't available in the app.",
  PAYMENTS_UNAVAILABLE: () => 'Online payment isn’t switched on yet.',
  PAYMENT_INVALID: () => "We couldn't confirm that payment. You haven't been charged twice.",
  ALREADY_SUBSCRIBED: () => 'You already have this.',
  PLAN_UNAVAILABLE: () => "This plan can't be bought right now.",
  NO_SUBSCRIPTION: () => 'There is nothing to cancel.',
  REFUND_INVALID: () => 'That refund amount is more than what is left of the payment.',

  ORDERS_UNAVAILABLE: () => "This shop isn't taking orders right now.",
  NOT_DELIVERING_NOW: () => "This shop isn't delivering right now. Try during its delivery hours.",
  SHOP_ORDER_LIMIT: () => 'This shop has taken all the orders it can this month. Try another shop or ask them directly.',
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
  ORDER_COUPON_INVALID: (e) => {
    switch (e.detail<OrderCouponProblem>('reason')) {
      case 'used':
        return 'This coupon was already used.';
      case 'expired':
        return 'This coupon has expired.';
      case 'in_store':
        return 'This coupon only works at the shop. Show it at the counter.';
      case 'items': {
        const items = e.detail<string[]>('items') ?? [];
        return items.length
          ? `This coupon is only for ${items.join(', ')}.`
          : "This coupon isn't for the items in your cart.";
      }
      case 'min_bill': {
        const minBill = e.detail<number>('minBill');
        return minBill
          ? `This coupon works on bills of ₹${formatRupees(minBill)} or more. Add more items to use it.`
          : 'Your cart is under the minimum bill of this coupon.';
      }
      default:
        return "This code isn't one of your coupons for this shop. Check it in your wallet.";
    }
  },
  ADDRESS_INCOMPLETE: () => 'Add the address line and area to this location first.',
  OWN_SHOP_ORDER: () => "You can't order from your own shop.",
  ORDER_STATE_INVALID: () => 'This order has already moved on. Refreshing it.',

  ORDER_TOO_LARGE: (e) => {
    const max = e.detail<number>('maxTotal');
    return max != null
      ? `One order can be up to ₹${formatRupees(max)}. Split it into smaller orders.`
      : 'This order is too large. Split it into smaller orders.';
  },

  ALREADY_REPORTED: () => 'You already reported this recently. Our team is checking it.',
  REPORTING_DISABLED: () => "You can't send reports any more.",
  APPROVAL_DECIDED: () => 'This request was already decided.',
  SUBSCRIPTION_CHANGED: () =>
    'This request no longer fits: the subscription ended or changed. Nothing was changed.',

  BAD_REQUEST: () => "That request wasn't understood. Please try again.",
  CONFLICT: () => 'This changed while you were looking. Refresh and try again.',
  TOKEN_EXPIRED: () => 'Your session ended. Please log in again.',
  CAPTCHA_REQUIRED: () => 'Please complete the check to show you are not a robot.',
  PASSWORD_CHANGE_REQUIRED: () => 'Set a new password to continue.',
  ITEMS_LIMIT_REACHED: (e) => {
    const limit = e.detail<number>('limit');
    return limit != null
      ? `A shop can have up to ${limit.toLocaleString('en-IN')} items. Delete or reuse an item to add another.`
      : 'Your shop has the most items allowed.';
  },
  OFFER_IMAGE_REQUIRED: () => 'Add at least one photo to the offer.',
  COUPON_REQUIRED: () => 'Set how many coupons to give before publishing.',
  BANNER_STATE_INVALID: () => "That can't be done to this banner in its current state.",
  CHECKOUT_IN_PROGRESS: (e) =>
    e.detail<boolean>('processing')
      ? 'Your payment is still being taken. It can take up to a day; you don’t need to do anything.'
      : 'A payment is already open for your shop. Finish or close it first.',
  CHECKOUT_ALREADY_PAID: () => 'Your earlier payment went through, so this is already paid.',

  EVENT_IMAGE_REQUIRED: () => 'Add 1 to 3 photos of the event.',
  EVENT_LOCKED: () => "This event is paid for, so its date, time and place can't change.",
  EVENT_STATE_INVALID: () => "That can't be done to this event in its current state.",
  EVENT_DATES_INVALID: (e) => {
    const days = e.detail<number>('maxDays');
    return days != null
      ? `An event post can show for at most ${days} days.`
      : 'The event date must be today or later, and within a year.';
  },
  EVENT_POSTING_BLOCKED: () => 'Adsapp stopped this account from posting events. Contact support.',

  APPOINTMENTS_UNAVAILABLE: (e) => {
    switch (e.detail<string>('reason')) {
      case 'package':
        return inPhoneApp()
          ? "Token booking isn't in your package."
          : 'Bookings need a package with Appointments.';
      case 'off':
        return "This shop isn't taking bookings right now.";
      case 'no_sessions':
        return "This shop hasn't set any booking sessions yet.";
      case 'shop_not_live':
        return "This shop isn't live on Adsapp right now.";
      default:
        return "This shop isn't taking bookings right now.";
    }
  },
  SESSION_FULL: () => 'Every token in this session is taken. Pick another session.',
  SESSION_UNAVAILABLE: (e) =>
    e.detail<string>('reason') === 'queue_unavailable'
      ? "This doctor or counter isn't taking bookings right now. Pick another."
      : "This session can't be booked: it's closed, over, or outside the booking days.",
  APPOINTMENT_LIMIT: (e) => {
    const limit = e.detail<number>('limit');
    if (limit == null) return 'You already hold the most tokens allowed at this shop.';
    return e.detail<string>('scope') === 'day'
      ? `You can hold ${limit} tokens at this shop on one day.`
      : `You already hold ${limit} upcoming tokens here. Cancel one to book another.`;
  },
  APPOINTMENT_STATE_INVALID: () => 'This token has already moved on. Refreshing it.',
  OWN_SHOP_APPOINTMENT: () => "You can't book a token at your own shop.",
  QUEUE_HAS_BOOKINGS: (e) => {
    const n = e.detail<number>('upcoming');
    return `${n ? `${n} upcoming ${n === 1 ? 'token' : 'tokens'}` : 'Upcoming tokens'} still in this queue. Close its days on the token board first; the customers will be told.`;
  },

  VIDEO_LINK_INVALID: () => 'Paste a YouTube Shorts link (youtube.com/shorts/… or youtu.be/…).',
  VIDEO_UNAVAILABLE: () =>
    "YouTube says this video is private, removed or can't be shown on other sites.",
  VIDEO_ALREADY_POSTED: () => 'This video is already on Adsapp.',
  VIDEO_POSTING_BLOCKED: () => 'Adsapp stopped this account from posting videos. Contact support.',
  VIDEO_NOT_FROM_CHANNEL: (e) => {
    const ch = e.detail<string>('channel');
    return ch
      ? `Post videos from your approved channel (${ch}).`
      : 'Post videos from your approved channel.';
  },

  CREATOR_REQUIRED: () => 'This is for approved Adsapp creators.',
  CREATOR_MIN_SUBSCRIBERS: (e) => {
    const min = e.detail<number>('minimum');
    return min != null
      ? `Your channel needs at least ${min.toLocaleString('en-IN')} subscribers to apply.`
      : "Your channel doesn't have enough subscribers yet.";
  },
  CREATOR_REAPPLY_WAIT: (e) => {
    const at = e.detail<string>('reapplyAt');
    return at
      ? `You can apply again from ${new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}.`
      : 'You can apply again a little later.';
  },
  CREATOR_BLOCKED: () => "This account can't join the creator programme. Contact support.",
  CREATOR_APPLICATION_EXISTS: () => 'You already applied, or you are already a creator.',
  CHANNEL_ALREADY_CREATOR: () => 'This channel already belongs to another creator.',
  CODE_INVALID: () => "That creator code isn't valid.",
  CODE_ALREADY_USED: () => 'This account already used a creator code.',
  CODE_WINDOW_CLOSED: () => 'Creator codes are only for new accounts.',
  CODE_ENTRY_LOCKED: (e) => `Too many wrong codes. Try again in ${wait(e)}.`,
  REEL_REQUEST_LIMIT: (e) => {
    const limit = e.detail<number>('limit');
    return limit != null
      ? `You can have up to ${limit} open reel requests.`
      : 'You have the most open reel requests allowed.';
  },
};

/** User-facing text for any error thrown by the API client (or anything else). */
export function errorMessage(error: unknown): string {
  if (isApiError(error)) {
    const fmt = MESSAGES[error.code];
    return fmt ? fmt(error) : error.message;
  }
  return 'Something went wrong. Please try again.';
}
