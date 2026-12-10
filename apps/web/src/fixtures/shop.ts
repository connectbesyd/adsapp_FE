import {
  type BillingOverview,
  type DeliverySettings,
  type InsightMetric,
  type ItemList,
  type OfferStatsList,
  type OwnerOffer,
  type OwnerShop,
  type PlanList,
  type RecentRedemptions,
  type RedeemPreview,
  type ShopInsights,
  type ShopOrder,
  type ShopOrderPage,
  type ShopPaymentList,
  type StaffList,
  DEFAULT_SHOP_TIMINGS,
} from '@adsapp/shared';
import { categories, feedItems, publicShop } from './browse';
import { photo, poster } from './media';

// Rounded to the hour so the server render and the browser agree.
const now = Math.floor(Date.now() / 3_600_000) * 3_600_000;
const iso = (h: number) => new Date(now + h * 3_600_000).toISOString();
const day = (d: number) => new Date(now + d * 86_400_000).toISOString().slice(0, 10);

export const plans: PlanList = {
  plans: [
    { code: 'free', name: 'Free', priceMonthly: 0, priceWithGst: 0, maxOffers: 0, maxCoupons: 0, maxBanners: 0, maxStaff: 0, deliveryAddonAllowed: true, priorityRanking: false, notifyFollowers: false, allInsights: false },
    { code: 'basic', name: 'Basic', priceMonthly: 49900, priceWithGst: 58882, maxOffers: 20, maxCoupons: 3, maxBanners: 0, maxStaff: 1, deliveryAddonAllowed: true, priorityRanking: false, notifyFollowers: true, allInsights: true },
    { code: 'premium', name: 'Premium', priceMonthly: 149900, priceWithGst: 176882, maxOffers: 80, maxCoupons: 3, maxBanners: 3, maxStaff: 1, deliveryAddonAllowed: true, priorityRanking: true, notifyFollowers: true, allInsights: true },
  ],
  deliveryAddon: { priceMonthly: 29900, priceWithGst: 35282 },
  gstPercent: 18,
  paymentsEnabled: false,
};

export const ownerShop: OwnerShop = {
  id: publicShop.id,
  slug: publicShop.slug,
  name: publicShop.name,
  description: publicShop.description,
  category: categories.find((c) => c.slug === 'fashion')!,
  area: { id: 'a1', name: 'Kakkanad' },
  logo: publicShop.logo,
  signboardPhoto: publicShop.signboardPhoto,
  bannerImage: publicShop.bannerImage,
  photos: publicShop.photos,
  location: publicShop.location,
  addressLine: publicShop.addressLine,
  landmark: publicShop.landmark,
  pincode: publicShop.pincode,
  timings: { ...DEFAULT_SHOP_TIMINGS, sun: [], holidays: ['sun'] },
  whatsapp: '+919000000001',
  landline: '0484 242 1234',
  planCode: 'basic',
  deliveryAddonActive: true,
  deliveryLive: true,
  itemsEnabled: true,
  followerCount: 1284,
  statusCard: { status: 'live', statusReason: null, wizardStep: 4, missing: [], publishedAt: iso(-24 * 9), goLiveAt: null, wentLiveAt: iso(-24 * 9 + 1) },
  createdAt: iso(-24 * 10),
  updatedAt: iso(-2),
};

/** A shop mid-wizard, for the setup screens. */
export const newShop: OwnerShop = {
  ...ownerShop,
  name: 'Malabar Bakes',
  slug: 'malabar-bakes-2kd9',
  description: null,
  logo: null,
  signboardPhoto: null,
  bannerImage: null,
  photos: [],
  location: null,
  addressLine: null,
  landmark: null,
  pincode: null,
  timings: null,
  whatsapp: null,
  landline: null,
  planCode: 'free',
  deliveryAddonActive: false,
  deliveryLive: false,
  itemsEnabled: false,
  followerCount: 0,
  statusCard: { status: 'setting_up', statusReason: null, wizardStep: 1, missing: ['location', 'timings', 'whatsapp'], publishedAt: null, goLiveAt: null, wentLiveAt: null },
};

const coupon = (claimed: number, total: number, redeemed: number) => ({
  id: `cp-${claimed}-${total}`,
  totalLimit: total,
  claimedCount: claimed,
  redeemedCount: redeemed,
  remaining: total - claimed,
  expiresAt: iso(24 * 6),
  isActive: true,
});

export const ownerOffers: OwnerOffer[] = [
  { id: 'o1', title: feedItems[0]!.offer.title, poster: feedItems[0]!.offer.poster, discountType: 'percent', discountValue: 50, buyQty: null, getQty: null, discountLabel: '50% off', terms: 'Valid on MRP items only. Not valid with other offers.', validFrom: iso(-20), validTo: iso(24 * 6), state: 'live', statusReason: null, items: [{ id: 'i1', name: 'Linen shirt' }], coupon: coupon(13, 50, 6), locked: true, publishedAt: iso(-20), createdAt: iso(-26), updatedAt: iso(-20) },
  { id: 'o6', title: 'Kurtis from ₹499', poster: poster('p6', 'Kurtis', 'From ₹499', '#9d174d', '#f472b6'), discountType: 'flat', discountValue: 20000, buyQty: null, getQty: null, discountLabel: '₹200 off', terms: null, validFrom: iso(-30), validTo: iso(24 * 9), state: 'live', statusReason: null, items: [], coupon: null, locked: false, publishedAt: iso(-30), createdAt: iso(-31), updatedAt: iso(-30) },
  { id: 'o7', title: 'Christmas: buy 2 shirts, get 1 free', poster: poster('p7', 'Xmas', 'Buy 2 get 1', '#14532d', '#dc2626'), discountType: 'buy_x_get_y', discountValue: null, buyQty: 2, getQty: 1, discountLabel: 'Buy 2 get 1 free', terms: null, validFrom: iso(24 * 20), validTo: iso(24 * 35), state: 'scheduled', statusReason: null, items: [], coupon: null, locked: false, publishedAt: iso(-1), createdAt: iso(-2), updatedAt: iso(-1) },
  { id: 'o8', title: 'Onam silk sarees 30% off', poster: null, discountType: 'percent', discountValue: 30, buyQty: null, getQty: null, discountLabel: '30% off', terms: null, validFrom: iso(24 * 2), validTo: iso(24 * 12), state: 'draft', statusReason: null, items: [], coupon: null, locked: false, publishedAt: null, createdAt: iso(-3), updatedAt: iso(-3) },
  { id: 'o9', title: 'Monsoon clearance', poster: poster('p9', 'Monsoon', 'Clearance', '#1e3a8a', '#0ea5e9'), discountType: 'percent', discountValue: 40, buyQty: null, getQty: null, discountLabel: '40% off', terms: null, validFrom: iso(-24 * 60), validTo: iso(-24 * 30), state: 'expired', statusReason: null, items: [], coupon: null, locked: false, publishedAt: iso(-24 * 60), createdAt: iso(-24 * 61), updatedAt: iso(-24 * 30) },
];

export const ownerItems: ItemList = {
  itemsEnabled: true,
  items: publicShop.items.map((i, n) => ({ ...i, isHidden: n === 3, createdAt: iso(-24 * 5), updatedAt: iso(-24) })),
};

const customer = (name: string, phone: string) => ({ name, phone });

export const shopOrders: ShopOrderPage = {
  counts: { placed: 2, active: 4 },
  nextCursor: null,
  orders: [
    { id: 'so1', number: 10241, status: 'placed', statusReason: null, subtotal: 74900, deliveryFee: 3000, total: 77900, paymentMethod: 'cash_on_delivery', createdAt: iso(-0.05), customer: customer('Asha', '+919000000002'), area: 'Kakkanad', itemCount: 1, nextStatuses: ['accepted', 'rejected', 'cancelled'] },
    { id: 'so2', number: 10240, status: 'placed', statusReason: null, subtotal: 199900, deliveryFee: 0, total: 199900, paymentMethod: 'cash_on_delivery', createdAt: iso(-0.2), customer: customer('Vivek', '+919000000003'), area: 'Thrikkakara', itemCount: 3, nextStatuses: ['accepted', 'rejected', 'cancelled'] },
    { id: 'so3', number: 10236, status: 'preparing', statusReason: null, subtotal: 49900, deliveryFee: 3000, total: 52900, paymentMethod: 'cash_on_delivery', createdAt: iso(-1), customer: customer('Neha', '+919876500001'), area: 'Kakkanad', itemCount: 1, nextStatuses: ['out_for_delivery'] },
    { id: 'so4', number: 10234, status: 'out_for_delivery', statusReason: null, subtotal: 124800, deliveryFee: 3000, total: 127800, paymentMethod: 'cash_on_delivery', createdAt: iso(-1.4), customer: customer('Ryan', '+919000000001'), area: 'Kakkanad', itemCount: 2, nextStatuses: ['delivered'] },
    { id: 'so5', number: 10210, status: 'delivered', statusReason: null, subtotal: 45000, deliveryFee: 0, total: 45000, paymentMethod: 'cash_on_delivery', createdAt: iso(-30), customer: customer('Fathima', '+919876500002'), area: 'Kakkanad', itemCount: 4, nextStatuses: [] },
  ],
};

export const shopOrder: ShopOrder = {
  ...shopOrders.orders[0]!,
  items: [{ itemId: 'i1', name: 'Linen shirt', price: 74900, quantity: 1, lineTotal: 74900 }],
  note: 'Size L please. Call when you reach the gate.',
  address: { label: 'Home', line: 'Flat 2C, Pearl Residency', landmark: 'Behind Bharat Matha College', area: 'Kakkanad', pincode: '682021', lat: 10.0201, lng: 76.3355 },
  timeline: [{ status: 'placed', at: iso(-0.05), reason: null, by: 'customer' }],
};

export const redeemPreview: RedeemPreview = {
  claimId: 'cl1',
  code: 'K7MX4PQR',
  status: 'active',
  customerFirstName: 'Ryan',
  offer: { id: 'o1', title: feedItems[0]!.offer.title, discountLabel: '50% off', terms: 'Valid on MRP items only.' },
  expiresAt: iso(24 * 6),
  redeemedAt: null,
};

export const recentRedemptions: RecentRedemptions = {
  redemptions: [
    { claimId: 'r1', code: 'PQ8RS2TU', customerFirstName: 'Ryan', offerTitle: feedItems[0]!.offer.title, discountLabel: '50% off', redeemedAt: iso(-2), redeemedBy: 'Rani (owner)' },
    { claimId: 'r2', code: 'ZX4CV7BN', customerFirstName: 'Meera', offerTitle: feedItems[0]!.offer.title, discountLabel: '50% off', redeemedAt: iso(-5), redeemedBy: 'Ravi' },
  ],
};

function metric(base: number, days: number, seed: number): InsightMetric {
  const series = Array.from({ length: days }, (_, i) => ({
    date: day(i - days + 1),
    value: Math.max(0, Math.round(base + Math.sin((i + seed) / 2.2) * base * 0.45 + (i / days) * base * 0.4)),
  }));
  const total = series.reduce((s, p) => s + p.value, 0);
  const previousTotal = Math.round(total * 0.82);
  return { total, previousTotal, changePercent: Math.round(((total - previousTotal) / previousTotal) * 1000) / 10, series };
}

export const insights: ShopInsights = {
  range: 30,
  from: day(-29),
  to: day(0),
  followerCount: 1284,
  allInsights: true,
  metrics: {
    followers: metric(6, 30, 1),
    visitors: metric(48, 30, 2),
    couponClicks: metric(9, 30, 3),
    itemClicks: metric(15, 30, 4),
    buyers: metric(3, 30, 5),
    claims: metric(4, 30, 6),
    redemptions: metric(2, 30, 7),
    orders: metric(2, 30, 8),
  },
};

export const offerStats: OfferStatsList = {
  range: 30,
  from: day(-29),
  to: day(0),
  offers: [
    { offerId: 'o1', title: ownerOffers[0]!.title, views: 1840, couponClicks: 96, claims: 13, redemptions: 6, orders: 3 },
    { offerId: 'o6', title: ownerOffers[1]!.title, views: 620, couponClicks: 0, claims: 0, redemptions: 0, orders: 1 },
  ],
};

export const billing: BillingOverview = {
  plan: plans.plans[1]!,
  subscription: { id: 'sub1', kind: 'plan', planCode: 'basic', status: 'active', amount: 58882, currentPeriodStart: iso(-24 * 9), currentPeriodEnd: iso(24 * 21), graceUntil: null, cancelAtPeriodEnd: false, manual: false },
  deliveryAddon: {
    availableOnPlan: true,
    active: true,
    activeUntil: iso(24 * 21),
    subscription: { id: 'sub2', kind: 'delivery_addon', planCode: null, status: 'active', amount: 35282, currentPeriodStart: iso(-24 * 9), currentPeriodEnd: iso(24 * 21), graceUntil: null, cancelAtPeriodEnd: false, manual: true },
    priceWithGst: 35282,
  },
  usage: { offers: { used: 2, limit: 20 }, coupons: { used: 1, limit: 3 }, staff: { used: 1, limit: 1 } },
  paymentsEnabled: false,
};

export const payments: ShopPaymentList = {
  payments: [
    { id: 'pay1', purpose: 'subscription', description: 'Basic plan', status: 'paid', amount: 58882, gstAmount: 8982, refundedAmount: 0, method: 'upi', invoiceNumber: 'ADS/26-27/000014', periodStart: iso(-24 * 9), periodEnd: iso(24 * 21), failureReason: null, paidAt: iso(-24 * 9), createdAt: iso(-24 * 9) },
  ],
};

export const staff: StaffList = {
  limit: { max: 1, active: 1 },
  staff: [{ id: 'st1', name: 'Ravi Kumar', loginId: 'ravi@trendy-wear-k2p4', status: 'active', hasLoggedIn: true, addedAt: iso(-24 * 7) }],
};

export const deliverySettings: DeliverySettings = {
  addon: { active: true, activeUntil: iso(24 * 21), availableOnPlan: true },
  enabled: true,
  live: true,
  radiusM: 5000,
  fee: 3000,
  minOrderValue: 20000,
  freeDeliveryAbove: 99900,
  timeMinMinutes: 30,
  timeMaxMinutes: 45,
  hours: { open: '10:00', close: '20:00' },
};

export const shopFrontPhoto = photo('front', 'Shop front', '#9aa7c7', '#4a5578');
