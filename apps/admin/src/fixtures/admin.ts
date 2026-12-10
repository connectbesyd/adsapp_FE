import {
  type ActivityLogPage,
  type AdminAccountList,
  type AdminArea,
  type AdminCategory,
  type AdminCity,
  type AdminOverview,
  type AdminPaymentPage,
  type AdminPlanList,
  type AdminShopDetail,
  type AdminShopSummary,
  type AdminSubscriptionPage,
  type AdminTicket,
  type AdminTicketPage,
  type AdminUserDetail,
  type AdminUserPage,
  type ApprovalList,
  type LookupResult,
  type ModerationQueue,
  type NewShops,
  type RevenueReport,
} from '@adsapp/shared';

/** Design-phase fixtures for the admin panel (PRD §8 step 2), rounded to the hour. */
const now = Math.floor(Date.now() / 3_600_000) * 3_600_000;
const iso = (h: number) => new Date(now + h * 3_600_000).toISOString();
const day = (d: number) => new Date(now + d * 86_400_000).toISOString().slice(0, 10);
const uid = (n: number) => `00000000-0000-4000-b000-${String(n).padStart(12, '0')}`;

const svg = (label: string, bg: string) => ({
  key: `f-${label}`,
  url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${bg}"/><text x="20" y="270" font-family="Arial" font-size="32" font-weight="700" fill="#fff">${label}</text></svg>`)}`,
});

export const overview: AdminOverview = {
  shops: { newLast7Days: 18, goingLive: 3, live: 142, paused: 2, suspended: 1 },
  subscriptions: { active: 61, paymentFailed: 2, expiringIn7Days: 7 },
  revenueThisMonth: 4_812_300,
  ordersToday: 36,
  ordersWaiting: 4,
  couponsClaimedToday: 128,
  couponsRedeemedToday: 51,
  openTickets: 9,
  unassignedTickets: 3,
  openReports: 5,
  pendingApprovals: 2,
};

const shop = (n: number, name: string, status: AdminShopSummary['status'], plan: AdminShopSummary['planCode'], extra: Partial<AdminShopSummary> = {}): AdminShopSummary => ({
  id: uid(n),
  name,
  slug: name.toLowerCase().replace(/\W+/g, '-'),
  status,
  statusReason: null,
  planCode: plan,
  area: { id: uid(900), name: 'Kakkanad' },
  category: { id: uid(800), name: 'Fashion & Clothing' },
  owner: { id: uid(100 + n), name: ['Rani', 'Joseph', 'Fathima', 'Arun', 'Meera', 'Biju'][n % 6]!, phone: `+9190000000${String(10 + n)}`, email: `owner${n}@example.com` },
  signboardPhoto: svg(name, ['#4a5578', '#7a1f1f', '#0f7a3a', '#b45309'][n % 4]!),
  location: { lat: 10.0159 + n * 0.002, lng: 76.3419 + n * 0.0015 },
  followerCount: [1284, 912, 0, 340, 15, 77][n % 6]!,
  openReports: 0,
  publishedAt: iso(-24 * n),
  goLiveAt: null,
  wentLiveAt: status === 'live' ? iso(-24 * n + 1) : null,
  createdAt: iso(-24 * n - 2),
  ...extra,
});

export const shops: AdminShopSummary[] = [
  shop(1, 'Trendy Wear', 'live', 'basic'),
  shop(2, 'Classic Collections', 'live', 'premium'),
  shop(3, 'Royal Boutique', 'paused', 'free', { statusReason: 'Address does not match the pin', openReports: 3 }),
  shop(4, 'Fresh Basket', 'live', 'basic'),
  shop(5, 'Quick Mobiles', 'going_live', 'free', { goLiveAt: iso(0.6), wentLiveAt: null }),
  shop(6, 'Biju Bakes', 'setting_up', 'free', { publishedAt: null, wentLiveAt: null }),
];

export const newShops: NewShops = {
  waiting: [shops[4]!],
  recent: [shops[0]!, shops[3]!],
};

export const shopDetail: AdminShopDetail = {
  ...shops[0]!,
  description: 'Men’s and women’s fashion in Kakkanad since 2012.',
  addressLine: 'Ground floor, Kuriakose Building, Seaport-Airport Rd',
  landmark: 'Opposite Civil Station',
  pincode: '682030',
  whatsapp: '+919000000001',
  landline: '0484 242 1234',
  photos: [svg('Inside', '#7c3aed'), svg('Front', '#2563eb')],
  deliveryAddonUntil: iso(24 * 21),
  deliveryEnabled: true,
  subscriptions: [{ id: uid(50), kind: 'plan', planCode: 'basic', status: 'active', amount: 58882, currentPeriodStart: iso(-24 * 9), currentPeriodEnd: iso(24 * 21), graceUntil: null, cancelAtPeriodEnd: false, manual: false }],
  counts: { liveOffers: 2, items: 4, staff: 1, ordersLast30Days: 23, redemptionsLast30Days: 41, reportsTotal: 0 },
};

export const moderation: ModerationQueue = {
  groups: [
    {
      shop: { id: shops[2]!.id, name: 'Royal Boutique', slug: shops[2]!.slug, status: 'live', statusReason: null },
      openReports: 3,
      reporters: 3,
      reasons: [
        { reason: 'wrong_location', count: 2 },
        { reason: 'offer_not_honoured', count: 1 },
      ],
      lastReportAt: iso(-2),
      reports: [
        { id: uid(301), targetType: 'shop', targetId: shops[2]!.id, targetTitle: null, reason: 'wrong_location', note: 'The pin is 2 km away, shop is not there.', photo: svg('Empty plot', '#6b7280'), status: 'open', resolutionNote: null, reporter: { id: uid(201), name: 'Asha', canReport: true }, createdAt: iso(-30), handledAt: null },
        { id: uid(302), targetType: 'shop', targetId: shops[2]!.id, targetTitle: null, reason: 'wrong_location', note: null, photo: null, status: 'open', resolutionNote: null, reporter: { id: uid(202), name: 'Vivek', canReport: true }, createdAt: iso(-12), handledAt: null },
        { id: uid(303), targetType: 'offer', targetId: uid(401), targetTitle: '60% off everything', reason: 'offer_not_honoured', note: 'They refused the coupon.', photo: null, status: 'open', resolutionNote: null, reporter: { id: uid(203), name: 'Neha', canReport: true }, createdAt: iso(-2), handledAt: null },
      ],
    },
    {
      shop: { id: shops[3]!.id, name: 'Fresh Basket', slug: shops[3]!.slug, status: 'live', statusReason: null },
      openReports: 1,
      reporters: 1,
      reasons: [{ reason: 'duplicate', count: 1 }],
      lastReportAt: iso(-20),
      reports: [{ id: uid(304), targetType: 'shop', targetId: shops[3]!.id, targetTitle: null, reason: 'duplicate', note: 'Same shop listed twice?', photo: null, status: 'open', resolutionNote: null, reporter: { id: uid(204), name: null, canReport: true }, createdAt: iso(-20), handledAt: null }],
    },
  ],
};

export const users: AdminUserPage = {
  nextCursor: null,
  users: [
    { id: uid(201), name: 'Asha Menon', phone: '+919000000002', email: 'asha@example.com', role: 'user', status: 'active', canReport: true, shop: null, lastLoginAt: iso(-3), createdAt: iso(-24 * 30) },
    { id: uid(101), name: 'Rani', phone: '+919000000011', email: 'owner1@example.com', role: 'owner', status: 'active', canReport: true, shop: { id: shops[0]!.id, name: 'Trendy Wear' }, lastLoginAt: iso(-1), createdAt: iso(-24 * 10) },
    { id: uid(205), name: 'Ravi Kumar', phone: null, email: null, role: 'staff', status: 'active', canReport: true, shop: { id: shops[0]!.id, name: 'Trendy Wear' }, lastLoginAt: iso(-5), createdAt: iso(-24 * 7) },
    { id: uid(206), name: 'Spammer', phone: '+919876500099', email: null, role: 'user', status: 'blocked', canReport: false, shop: null, lastLoginAt: iso(-200), createdAt: iso(-24 * 25) },
  ],
};

export const userDetail: AdminUserDetail = {
  ...users.users[0]!,
  counts: { orders: 3, coupons: 7, follows: 4, reports: 1 },
  recentOrders: [{ id: uid(601), number: 10234, status: 'out_for_delivery', total: 127800, shopName: 'Trendy Wear', createdAt: iso(-1) }],
  recentCoupons: [{ claimId: uid(701), code: 'K7MX4PQR', status: 'active', offerTitle: 'Festive AD Offer', shopName: 'Trendy Wear', createdAt: iso(-3) }],
  follows: [{ shopId: shops[0]!.id, name: 'Trendy Wear' }, { shopId: shops[3]!.id, name: 'Fresh Basket' }],
};

export const lookup: LookupResult = {
  orders: [
    {
      id: uid(601),
      number: 10234,
      status: 'out_for_delivery',
      statusReason: null,
      shop: { id: shops[0]!.id, name: 'Trendy Wear' },
      customer: { id: uid(201), name: 'Asha Menon', phone: '+919000000002' },
      items: [{ itemId: uid(1), name: 'Linen shirt', price: 74900, quantity: 1, lineTotal: 74900 }],
      subtotal: 74900,
      deliveryFee: 3000,
      total: 77900,
      area: 'Kakkanad',
      timeline: [
        { status: 'placed', at: iso(-1), reason: null, by: 'customer' },
        { status: 'accepted', at: iso(-0.8), reason: null, by: 'shop' },
        { status: 'out_for_delivery', at: iso(-0.3), reason: null, by: 'shop' },
      ],
      createdAt: iso(-1),
    },
  ],
  coupons: [],
  users: [],
};

const sub = (n: number, shopIdx: number, status: AdminSubscriptionPage['subscriptions'][number]['status'], kind: 'plan' | 'delivery_addon' = 'plan') => ({
  id: uid(500 + n),
  kind,
  planCode: kind === 'plan' ? (shops[shopIdx]!.planCode === 'free' ? 'basic' : shops[shopIdx]!.planCode) : null,
  status,
  amount: kind === 'plan' ? 58882 : 35282,
  currentPeriodStart: iso(-24 * 25),
  currentPeriodEnd: iso(24 * (status === 'past_due' ? -1 : 5)),
  graceUntil: status === 'past_due' ? iso(24 * 2) : null,
  cancelAtPeriodEnd: false,
  manual: n === 3,
  shop: { id: shops[shopIdx]!.id, name: shops[shopIdx]!.name, slug: shops[shopIdx]!.slug },
  razorpaySubscriptionId: n === 3 ? null : `sub_Px${n}A9kQ2`,
  activatedAt: iso(-24 * 25),
  cancelledAt: null,
  createdAt: iso(-24 * 25),
});

export const subscriptions: AdminSubscriptionPage = {
  nextCursor: null,
  subscriptions: [sub(1, 0, 'active'), sub(2, 1, 'active'), sub(3, 0, 'active', 'delivery_addon'), sub(4, 3, 'past_due')],
};

export const paymentsPage: AdminPaymentPage = {
  nextCursor: null,
  payments: [
    { id: uid(801), purpose: 'subscription', description: 'Basic plan', status: 'paid', amount: 58882, gstAmount: 8982, refundedAmount: 0, method: 'upi', invoiceNumber: 'ADS/26-27/000014', periodStart: iso(-24 * 9), periodEnd: iso(24 * 21), failureReason: null, paidAt: iso(-24 * 9), createdAt: iso(-24 * 9), shop: subscriptions.subscriptions[0]!.shop, subscriptionId: uid(501), razorpayPaymentId: 'pay_Q2x9Lm', refundedAt: null },
    { id: uid(802), purpose: 'subscription', description: 'Premium plan', status: 'paid', amount: 176882, gstAmount: 26982, refundedAmount: 0, method: 'card', invoiceNumber: 'ADS/26-27/000013', periodStart: iso(-24 * 12), periodEnd: iso(24 * 18), failureReason: null, paidAt: iso(-24 * 12), createdAt: iso(-24 * 12), shop: subscriptions.subscriptions[1]!.shop, subscriptionId: uid(502), razorpayPaymentId: 'pay_Q2a1Bc', refundedAt: null },
    { id: uid(803), purpose: 'subscription', description: 'Basic plan', status: 'failed', amount: 58882, gstAmount: 8982, refundedAmount: 0, method: null, invoiceNumber: null, periodStart: null, periodEnd: null, failureReason: 'Card declined by bank', paidAt: null, createdAt: iso(-24), shop: subscriptions.subscriptions[3]!.shop, subscriptionId: uid(504), razorpayPaymentId: null, refundedAt: null },
  ],
};

const revRow = (d: number, gross: number) => ({ key: day(d), label: day(d), payments: Math.max(1, Math.round(gross / 60000)), gross, gst: Math.round(gross - gross / 1.18), refunded: 0, net: gross });
export const revenue: RevenueReport = {
  groupBy: 'day',
  from: day(-13),
  to: day(0),
  rows: Array.from({ length: 14 }, (_, i) => revRow(i - 13, [58882, 176882, 0, 235764, 58882, 117764, 0, 353646, 58882, 176882, 94164, 0, 235764, 58882][i]!)),
  totals: { payments: 31, gross: 1_626_536, gst: 248_115, refunded: 0, net: 1_626_536 },
};

export const adminPlans: AdminPlanList = {
  settings: { graceDays: 3, followerNotifyDailyCap: 3 },
  plans: [
    { id: uid(1001), code: 'free', name: 'Free', priceMonthly: 0, priceWithGst: 0, maxOffers: 0, maxCoupons: 0, maxBanners: 0, maxStaff: 0, deliveryAddonAllowed: true, priorityRanking: false, notifyFollowers: false, allInsights: false, isActive: true, sortOrder: 0, razorpayPlanId: null, updatedAt: iso(-24 * 5) },
    { id: uid(1002), code: 'basic', name: 'Basic', priceMonthly: 49900, priceWithGst: 58882, maxOffers: 20, maxCoupons: 3, maxBanners: 0, maxStaff: 1, deliveryAddonAllowed: true, priorityRanking: false, notifyFollowers: true, allInsights: true, isActive: true, sortOrder: 1, razorpayPlanId: 'plan_B49900', updatedAt: iso(-24 * 5) },
    { id: uid(1003), code: 'premium', name: 'Premium', priceMonthly: 149900, priceWithGst: 176882, maxOffers: 80, maxCoupons: 3, maxBanners: 3, maxStaff: 1, deliveryAddonAllowed: true, priorityRanking: true, notifyFollowers: true, allInsights: true, isActive: true, sortOrder: 2, razorpayPlanId: 'plan_P149900', updatedAt: iso(-24 * 5) },
  ],
};

export const cities: AdminCity[] = [{ id: uid(1101), name: 'Kochi', state: 'Kerala', isActive: true, areaCount: 2 }];
export const areas: AdminArea[] = [
  { id: uid(900), cityId: uid(1101), cityName: 'Kochi', name: 'Kakkanad', slug: 'kochi-kakkanad', lat: 10.0159, lng: 76.3419, radiusM: 5000, isActive: true, shopCount: 142 },
  { id: uid(901), cityId: uid(1101), cityName: 'Kochi', name: 'Edappally', slug: 'kochi-edappally', lat: 10.0261, lng: 76.3084, radiusM: 3000, isActive: false, shopCount: 0 },
];
export const adminCategories: AdminCategory[] = [
  ['grocery', 'Grocery & Supermarket', 'shopping-basket', 21],
  ['restaurant', 'Restaurants & Cafés', 'utensils', 34],
  ['fashion', 'Fashion & Clothing', 'shirt', 28],
  ['electronics', 'Mobiles & Electronics', 'smartphone', 12],
].map(([slug, name, icon, count], i) => ({ id: uid(800 + i), slug: slug as string, name: name as string, icon: icon as string, sortOrder: i, isActive: true, shopCount: count as number }));

export const approvals: ApprovalList = {
  approvals: [
    { id: uid(1201), type: 'refund', status: 'pending', targetType: 'payment', targetId: uid(802), payload: { amount: 176882 }, reason: 'Charged twice on the same day; customer sent bank statement.', requestedBy: { id: uid(1302), name: 'Deepa', role: 'manager' }, decidedBy: null, decisionNote: null, decidedAt: null, createdAt: iso(-6) },
    { id: uid(1202), type: 'remove_content', status: 'pending', targetType: 'offer', targetId: uid(401), payload: { shopId: shops[2]!.id, content: { type: 'offer', id: uid(401) } }, reason: 'Offer not honoured, 2 reports.', requestedBy: { id: uid(1303), name: 'Anjali', role: 'support' }, decidedBy: null, decisionNote: null, decidedAt: null, createdAt: iso(-2) },
  ],
};

export const adminTickets: AdminTicketPage = {
  nextCursor: null,
  tickets: [
    { id: uid(1401), number: 1024, subject: 'Coupon not accepted at the shop', status: 'in_progress', shop: { id: shops[0]!.id, name: 'Trendy Wear' }, createdAt: iso(-48), updatedAt: iso(-5), createdBy: { id: uid(201), name: 'Asha Menon', role: 'user' }, assignedTo: { id: uid(1303), name: 'Anjali' } },
    { id: uid(1402), number: 1025, subject: 'How do I add a second staff login?', status: 'open', shop: null, createdAt: iso(-3), updatedAt: iso(-3), createdBy: { id: uid(101), name: 'Rani', role: 'owner' }, assignedTo: null },
  ],
};

export const adminTicket: AdminTicket = {
  ...adminTickets.tickets[0]!,
  messages: [
    { id: uid(1501), body: 'The shop said my coupon code was not valid, but it shows as active in my wallet.', from: 'customer', authorName: 'Asha Menon', internal: false, createdAt: iso(-48) },
    { id: uid(1502), body: 'Called the shop — the counter staff typed O instead of 0. Explained codes never use O.', from: 'adsapp', authorName: 'Anjali', internal: true, createdAt: iso(-6) },
    { id: uid(1503), body: 'Sorry about that! We have contacted Trendy Wear. Please try again.', from: 'adsapp', authorName: 'Anjali', internal: false, createdAt: iso(-5) },
  ],
};

export const accounts: AdminAccountList = {
  assignableRoles: ['admin', 'manager', 'support'],
  accounts: [
    { id: uid(1301), email: 'arjun@adsapp.in', name: 'Arjun', role: 'admin', status: 'active', createdBy: { id: uid(1300), name: 'Sharon', email: 'sharon@adsapp.in' }, lastLoginAt: iso(-4), createdAt: iso(-24 * 9) },
    { id: uid(1302), email: 'deepa@adsapp.in', name: 'Deepa', role: 'manager', status: 'active', createdBy: { id: uid(1301), name: 'Arjun', email: 'arjun@adsapp.in' }, lastLoginAt: iso(-1), createdAt: iso(-24 * 8) },
    { id: uid(1303), email: 'anjali@adsapp.in', name: 'Anjali', role: 'support', status: 'active', createdBy: { id: uid(1302), name: 'Deepa', email: 'deepa@adsapp.in' }, lastLoginAt: iso(-2), createdAt: iso(-24 * 6) },
    { id: uid(1304), email: 'new.support@adsapp.in', name: 'Nikhil', role: 'support', status: 'invited', createdBy: { id: uid(1302), name: 'Deepa', email: 'deepa@adsapp.in' }, lastLoginAt: null, createdAt: iso(-20) },
  ],
};

export const activity: ActivityLogPage = {
  nextCursor: '1203',
  entries: [
    { id: '1210', createdAt: iso(-1), action: 'shop.pause', actor: { id: uid(1302), name: 'Deepa', email: 'deepa@adsapp.in', role: 'manager' }, targetType: 'shop', targetId: shops[2]!.id, before: { status: 'live' }, after: { status: 'paused', reason: 'Address does not match the pin' }, ip: '103.21.44.10' },
    { id: '1209', createdAt: iso(-3), action: 'plan.update', actor: { id: uid(1300), name: 'Sharon', email: 'sharon@adsapp.in', role: 'super_admin' }, targetType: 'plan', targetId: 'basic', before: { priceMonthly: 39900 }, after: { priceMonthly: 49900 }, ip: '103.21.44.12' },
    { id: '1208', createdAt: iso(-20), action: 'admin.invite', actor: { id: uid(1302), name: 'Deepa', email: 'deepa@adsapp.in', role: 'manager' }, targetType: 'user', targetId: uid(1304), before: null, after: { email: 'new.support@adsapp.in', role: 'support' }, ip: '103.21.44.10' },
    { id: '1207', createdAt: iso(-30), action: 'shop.go_live', actor: null, targetType: 'shop', targetId: shops[3]!.id, before: { status: 'going_live' }, after: { status: 'live' }, ip: null },
  ],
};
