import {
  type AppNotification,
  type CustomerOrder,
  type CustomerOrderSummary,
  type FollowingList,
  type Profile,
  type SavedLocation,
  type Ticket,
  type TicketSummary,
  type WalletCoupon,
} from '@adsapp/shared';
import { feedItems, publicShop, shopCards } from './browse';

// Rounded to the hour so the server render and the browser agree.
const now = Math.floor(Date.now() / 3_600_000) * 3_600_000;
const iso = (h: number) => new Date(now + h * 3_600_000).toISOString();

const shopRef = (i: number) => {
  const s = shopCards[i]!;
  return { id: s.id, slug: s.slug, name: s.name, logo: s.logo };
};

export const profile: Profile = {
  id: 'u1',
  name: 'Ryan Mathew',
  phone: '+919000000001',
  phoneVerified: true,
  email: 'ryan@example.com',
  emailVerified: true,
  role: 'user',
  notifyOffers: true,
  hasGoogle: false,
  createdAt: iso(-24 * 40),
};

export const savedLocations: SavedLocation[] = [
  { id: '00000000-0000-4000-a000-000000000001', label: 'Home', lat: 10.0172, lng: 76.3401, line: 'Flat 4B, Skyline Apartments', landmark: 'Near Infopark gate', area: 'Kakkanad', pincode: '682030', isDefault: true },
  { id: '00000000-0000-4000-a000-000000000002', label: 'Work', lat: 10.0095, lng: 76.3612, line: 'Infopark Phase 1, Tower 3', landmark: null, area: 'Kakkanad', pincode: '682042', isDefault: false },
];

const walletShop = (i: number) => {
  const s = shopCards[i]!;
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    logo: s.logo,
    addressLine: s.addressLine,
    location: s.location,
    timings: publicShop.timings,
    isOpenNow: s.isOpenNow,
    whatsapp: '+919000000001',
  };
};

export const walletCoupons: WalletCoupon[] = [
  {
    claimId: 'cl1',
    code: 'K7MX4PQR',
    qrToken: 'qr_7f3a9c1e5b2d4f6a8c0e1b3d5f7a9c1e',
    status: 'active',
    claimedAt: iso(-3),
    expiresAt: iso(24 * 6),
    redeemedAt: null,
    offer: { id: 'o1', title: feedItems[0]!.offer.title, discountLabel: '50% off', terms: 'Valid on MRP items only.', poster: feedItems[0]!.offer.poster },
    shop: walletShop(0),
  },
  {
    claimId: 'cl2',
    code: 'HT29WXYZ',
    qrToken: 'qr_2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a',
    status: 'active',
    claimedAt: iso(-30),
    expiresAt: iso(26),
    redeemedAt: null,
    offer: { id: 'o3', title: feedItems[2]!.offer.title, discountLabel: 'Buy 2 get 1 free', terms: null, poster: feedItems[2]!.offer.poster },
    shop: walletShop(3),
  },
];

export const redeemedCoupons: WalletCoupon[] = [
  { ...walletCoupons[0]!, claimId: 'cl3', code: 'PQ8RS2TU', status: 'redeemed', redeemedAt: iso(-48), claimedAt: iso(-72) },
];

export const orderSummaries: CustomerOrderSummary[] = [
  { id: 'or1', number: 10234, status: 'out_for_delivery', statusReason: null, subtotal: 124800, deliveryFee: 3000, total: 127800, paymentMethod: 'cash_on_delivery', createdAt: iso(-1), shop: shopRef(0), itemCount: 2 },
  { id: 'or2', number: 10198, status: 'delivered', statusReason: null, subtotal: 45000, deliveryFee: 0, total: 45000, paymentMethod: 'cash_on_delivery', createdAt: iso(-50), shop: shopRef(3), itemCount: 5 },
  { id: 'or3', number: 10102, status: 'rejected', statusReason: 'Out of stock for the kurti in your size', subtotal: 49900, deliveryFee: 3000, total: 52900, paymentMethod: 'cash_on_delivery', createdAt: iso(-200), shop: shopRef(0), itemCount: 1 },
];

export const orderDetail: CustomerOrder = {
  ...orderSummaries[0]!,
  shop: { ...shopRef(0), whatsapp: '+919000000001', landline: '0484 242 1234' },
  items: [
    { itemId: 'i1', name: 'Linen shirt', price: 74900, quantity: 1, lineTotal: 74900 },
    { itemId: 'i2', name: 'Cotton kurti', price: 49900, quantity: 1, lineTotal: 49900 },
  ],
  note: 'Please call before coming. Ring the bell twice.',
  address: { label: 'Home', line: 'Flat 4B, Skyline Apartments', landmark: 'Near Infopark gate', area: 'Kakkanad', pincode: '682030', lat: 10.0172, lng: 76.3401 },
  timeline: [
    { status: 'placed', at: iso(-1), reason: null, by: 'customer' },
    { status: 'accepted', at: iso(-0.9), reason: null, by: 'shop' },
    { status: 'preparing', at: iso(-0.7), reason: null, by: 'shop' },
    { status: 'out_for_delivery', at: iso(-0.3), reason: null, by: 'shop' },
  ],
  canCancel: false,
};

export const notifications: AppNotification[] = [
  { id: 'n1', type: 'order_update', title: 'Order #10234 is on the way', body: 'Trendy Wear sent your order out for delivery.', link: '/orders/or1', shopId: null, offerId: null, orderId: 'or1', read: false, createdAt: iso(-0.3) },
  { id: 'n2', type: 'new_offer', title: 'Trendy Wear: Festive AD Offer', body: 'Flat 50% off men’s wear. Ends in 6 days.', link: `/s/${shopCards[0]!.slug}/offers/o1`, shopId: shopCards[0]!.id, offerId: 'o1', orderId: null, read: false, createdAt: iso(-20) },
  { id: 'n3', type: 'new_coupon', title: 'Fresh Basket has a new coupon', body: 'Buy 2 get 1 free on weekend veggies. Only 4 left!', link: `/s/${shopCards[3]!.slug}/offers/o3`, shopId: shopCards[3]!.id, offerId: 'o3', orderId: null, read: true, createdAt: iso(-26) },
  { id: 'n4', type: 'report_outcome', title: 'Thanks for your report', body: 'We checked Royal Boutique and asked the owner to fix the address.', link: null, shopId: null, offerId: null, orderId: null, read: true, createdAt: iso(-24 * 4) },
];

export const following: FollowingList = {
  shops: [
    { ...shopRef(0), isLive: true, muted: false, followedAt: iso(-24 * 10) },
    { ...shopRef(3), isLive: true, muted: true, followedAt: iso(-24 * 20) },
    { ...shopRef(2), isLive: false, muted: false, followedAt: iso(-24 * 30) },
  ],
};

export const tickets: TicketSummary[] = [
  { id: 't1', number: 1024, subject: 'Coupon not accepted at the shop', status: 'in_progress', shop: { id: shopCards[0]!.id, name: 'Trendy Wear' }, createdAt: iso(-48), updatedAt: iso(-5) },
  { id: 't2', number: 1003, subject: 'How do I change my phone number?', status: 'resolved', shop: null, createdAt: iso(-24 * 9), updatedAt: iso(-24 * 8) },
];

export const ticket: Ticket = {
  ...tickets[0]!,
  messages: [
    { id: 'm1', body: 'The shop said my coupon code was not valid, but it shows as active in my wallet.', from: 'customer', authorName: 'Ryan Mathew', internal: false, createdAt: iso(-48) },
    { id: 'm2', body: 'Sorry about that! We have contacted Trendy Wear. Could you tell us the time you visited?', from: 'adsapp', authorName: 'Anjali (Adsapp support)', internal: false, createdAt: iso(-5) },
  ],
};
