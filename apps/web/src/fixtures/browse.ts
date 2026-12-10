import {
  DEFAULT_SHOP_TIMINGS,
  type BannerList,
  type Category,
  type FeedItem,
  type OfferPage,
  type PublicShop,
  type ShopCard,
} from '@adsapp/shared';
import { banner, logo, photo, poster } from './media';

/** Pilot area from the backend seed: Kakkanad, Kochi. */
export const PILOT = { lat: 10.0159, lng: 76.3419, label: 'Kakkanad, Kochi' };

// Rounded to the hour so the server render and the browser agree.
const now = Math.floor(Date.now() / 3_600_000) * 3_600_000;
const iso = (offsetHours: number) => new Date(now + offsetHours * 3_600_000).toISOString();

export const categories: Category[] = [
  ['grocery', 'Grocery & Supermarket', 'shopping-basket'],
  ['restaurant', 'Restaurants & Cafés', 'utensils'],
  ['bakery', 'Bakery & Sweets', 'cake'],
  ['fashion', 'Fashion & Clothing', 'shirt'],
  ['footwear', 'Footwear', 'footprints'],
  ['electronics', 'Mobiles & Electronics', 'smartphone'],
  ['beauty', 'Beauty & Salon', 'sparkles'],
  ['pharmacy', 'Pharmacy & Health', 'pill'],
  ['home', 'Home & Furniture', 'sofa'],
  ['jewellery', 'Jewellery', 'gem'],
  ['stationery', 'Books & Stationery', 'book-open'],
  ['services', 'Services & Repairs', 'wrench'],
].map(([slug, name, icon], i) => ({
  id: `00000000-0000-4000-8000-0000000000${String(i + 10)}`,
  slug: slug!,
  name: name!,
  icon: icon!,
}));

const cat = (slug: string) => {
  const c = categories.find((x) => x.slug === slug)!;
  return { slug: c.slug, name: c.name };
};

const shopBase = [
  { id: 's1', slug: 'trendy-wear-k2p4', name: 'Trendy Wear', c: 'fashion', i: 'TW', bg: '#7a1f1f', d: 650, lat: 10.0182, lng: 76.3452, open: true },
  { id: 's2', slug: 'classic-collections-9xa1', name: 'Classic Collections', c: 'fashion', i: 'CC', bg: '#0f7a3a', d: 1200, lat: 10.0105, lng: 76.3489, open: true },
  { id: 's3', slug: 'royal-boutique-3mz8', name: 'Royal Boutique', c: 'fashion', i: 'RB', bg: '#1aa3a3', d: 2100, lat: 10.0303, lng: 76.3377, open: false },
  { id: 's4', slug: 'fresh-basket-77qe', name: 'Fresh Basket', c: 'grocery', i: 'FB', bg: '#2f7d32', d: 900, lat: 10.0121, lng: 76.3368, open: true },
  { id: 's5', slug: 'malabar-bakes-2kd9', name: 'Malabar Bakes', c: 'bakery', i: 'MB', bg: '#b45309', d: 3400, lat: 10.0451, lng: 76.3312, open: true },
  { id: 's6', slug: 'urban-style-5jt0', name: 'Urban Style', c: 'footwear', i: 'US', bg: '#3b3b98', d: 4800, lat: 9.9871, lng: 76.3498, open: true },
] as const;

export const shopCards: ShopCard[] = shopBase.map((s, idx) => ({
  id: `00000000-0000-4000-9000-00000000000${idx + 1}`,
  slug: s.slug,
  name: s.name,
  logo: logo(`logo-${s.id}`, s.i, s.bg),
  category: cat(s.c),
  addressLine: ['Seaport-Airport Rd', 'Infopark Phase 1', 'NGO Quarters', 'Kakkanad Jn', 'Thrikkakara', 'Chittethukara'][idx]!,
  location: { lat: s.lat, lng: s.lng },
  distanceM: s.d,
  isOpenNow: s.open,
  signboardPhoto: photo(`front-${s.id}`, s.name, '#9aa7c7', '#4a5578'),
  liveOffers: [4, 6, 2, 3, 1, 5][idx]!,
  liveCoupons: [1, 2, 0, 1, 1, 0][idx]!,
  followerCount: [1284, 912, 340, 2210, 156, 77][idx]!,
}));

const shopSummary = (i: number) => {
  const { signboardPhoto: _s, liveOffers: _o, liveCoupons: _c, followerCount: _f, ...rest } =
    shopCards[i]!;
  return rest;
};

export const feedItems: FeedItem[] = [
  {
    offer: {
      id: 'o1',
      title: 'Festive AD Offer — flat 50% off men’s wear',
      poster: poster('p1', 'Festive', 'Flat 50% off', '#8b1d1d', '#d97706'),
      discountType: 'percent',
      discountLabel: '50% off',
      validTo: iso(24 * 6),
      publishedAt: iso(-20),
    },
    coupon: { id: 'c1', remaining: 37, expiresAt: iso(24 * 6) },
    shop: shopSummary(0),
  },
  {
    offer: {
      id: 'o2',
      title: 'Buy more, save more: extra 15% on orders above ₹4,499',
      poster: poster('p2', 'Buy More', 'Save more', '#0f5132', '#198754'),
      discountType: 'percent',
      discountLabel: '15% off',
      validTo: iso(24 * 12),
      publishedAt: iso(-48),
    },
    coupon: null,
    shop: shopSummary(1),
  },
  {
    offer: {
      id: 'o3',
      title: 'Weekend veggies combo — buy 2 get 1 free',
      poster: poster('p3', 'Fresh', 'Weekend combo', '#166534', '#65a30d'),
      discountType: 'buy_x_get_y',
      discountLabel: 'Buy 2 get 1 free',
      validTo: iso(30),
      publishedAt: iso(-5),
    },
    coupon: { id: 'c3', remaining: 4, expiresAt: iso(30) },
    shop: shopSummary(3),
  },
  {
    offer: {
      id: 'o4',
      title: 'Plum cake season: ₹100 off every 1 kg cake',
      poster: poster('p4', 'Plum Cake', '₹100 off', '#7c2d12', '#ea580c'),
      discountType: 'flat',
      discountLabel: '₹100 off',
      validTo: iso(24 * 20),
      publishedAt: iso(-72),
    },
    coupon: { id: 'c4', remaining: 120, expiresAt: iso(24 * 20) },
    shop: shopSummary(4),
  },
  {
    offer: {
      id: 'o5',
      title: '#SoleFest — 40% off running shoes',
      poster: poster('p5', 'SoleFest', '40% off', '#1e3a8a', '#f97316'),
      discountType: 'percent',
      discountLabel: '40% off',
      validTo: iso(24 * 3),
      publishedAt: iso(-100),
    },
    coupon: null,
    shop: shopSummary(5),
  },
];

export const banners: BannerList = {
  banners: [
    { id: 'b1', image: banner('bn1', 'Summer Sale', 'The weekend only', '#a5dbe8', '#d8f1f7'), shopSlug: shopCards[0]!.slug, offerId: 'o1' },
    { id: 'b2', image: banner('bn2', 'Plum Cakes', 'Christmas preorders', '#fde68a', '#fef3c7'), shopSlug: shopCards[4]!.slug, offerId: null },
  ],
};

export const publicShop: PublicShop = {
  id: shopCards[0]!.id,
  slug: shopCards[0]!.slug,
  name: 'Trendy Wear',
  description:
    'Men’s and women’s fashion in Kakkanad since 2012. Festive collections, office wear and everyday basics.',
  category: cat('fashion'),
  areaName: 'Kakkanad',
  logo: shopCards[0]!.logo,
  signboardPhoto: photo('front-s1', 'Trendy Wear', '#9aa7c7', '#4a5578'),
  bannerImage: banner('shop-banner', 'Some people', 'may wonder', '#0b2a6f', '#3862fd'),
  photos: [
    photo('g1', 'New arrivals', '#c084fc', '#7c3aed'),
    photo('g2', 'Festive wear', '#fda4af', '#e11d48'),
    photo('g3', 'Store inside', '#93c5fd', '#2563eb'),
  ],
  location: shopCards[0]!.location,
  addressLine: 'Ground floor, Kuriakose Building, Seaport-Airport Rd',
  landmark: 'Opposite Civil Station',
  pincode: '682030',
  timings: { ...DEFAULT_SHOP_TIMINGS, sun: [], holidays: ['sun'] },
  isOpenNow: true,
  whatsapp: '+919000000001',
  landline: '0484 242 1234',
  followerCount: 1284,
  isFollowing: false,
  delivery: {
    radiusM: 5000,
    fee: 3000,
    minOrderValue: 20000,
    freeDeliveryAbove: 99900,
    timeMinMinutes: 30,
    timeMaxMinutes: 45,
    hours: { open: '10:00', close: '20:00' },
    deliversNow: true,
  },
  offers: [
    {
      ...feedItems[0]!.offer,
      terms: 'Valid on MRP items only. Not valid with other offers.',
      validFrom: iso(-20),
      items: [{ id: 'i1', name: 'Linen shirt' }],
      coupon: { ...feedItems[0]!.coupon!, claimed: false },
    },
    {
      id: 'o6',
      title: 'Kurtis from ₹499',
      poster: poster('p6', 'Kurtis', 'From ₹499', '#9d174d', '#f472b6'),
      discountType: 'flat',
      discountLabel: '₹200 off',
      validTo: iso(24 * 9),
      publishedAt: iso(-30),
      terms: null,
      validFrom: iso(-30),
      items: [],
      coupon: null,
    },
  ],
  items: [
    { id: 'i1', name: 'Linen shirt', description: 'Regular fit, 4 colours', category: 'Shirts', photo: photo('it1', 'Linen shirt', '#e0e7ff', '#6366f1'), price: 149900, offerPrice: 74900, discountPercent: 50, isOfferItem: true, inStock: true },
    { id: 'i2', name: 'Cotton kurti', description: null, category: 'Kurtis', photo: photo('it2', 'Cotton kurti', '#fce7f3', '#db2777'), price: 69900, offerPrice: 49900, discountPercent: 29, isOfferItem: true, inStock: true },
    { id: 'i3', name: 'Denim jeans', description: 'Slim fit', category: 'Jeans', photo: photo('it3', 'Denim', '#dbeafe', '#1d4ed8'), price: 199900, offerPrice: null, discountPercent: null, isOfferItem: false, inStock: true },
    { id: 'i4', name: 'Silk saree', description: 'Kasavu border', category: 'Sarees', photo: null, price: 459900, offerPrice: null, discountPercent: null, isOfferItem: false, inStock: false },
  ],
};

export const offerPage: OfferPage = {
  ...publicShop.offers[0]!,
  shop: {
    id: publicShop.id,
    slug: publicShop.slug,
    name: publicShop.name,
    logo: publicShop.logo,
    addressLine: publicShop.addressLine,
    location: publicShop.location,
    isOpenNow: publicShop.isOpenNow,
  },
};
