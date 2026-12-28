import { type PlatformSettings } from '@adsapp/shared';

/**
 * The platform's settings (A-09), one page per group. The menu lists these groups under Settings,
 * so a new group here gets its menu entry and its page by itself.
 */

type SettingKey = keyof PlatformSettings;
export interface SettingField {
  key: SettingKey;
  label: string;
  /** `rupees`: stored in paise, typed in ₹. */
  kind: 'number' | 'rupees' | 'switch';
  step?: number;
}

export interface SettingGroup {
  /** The page's address: /settings/<slug>. */
  slug: string;
  /** Its name in the menu and on the page. */
  title: string;
  about: string;
  fields: SettingField[];
}

export const SETTING_GROUPS: SettingGroup[] = [
  {
    slug: 'billing',
    title: 'Billing and shops',
    about: 'Small refunds, failed renewals, follower alerts, store items, banner reach and how long posts run.',
    fields: [
      {
        key: 'adminRefundLimit',
        label: 'Refund an admin can approve per payment (₹, incl. GST; 0 = only the super admin approves)',
        kind: 'rupees',
      },
      { key: 'graceDays', label: 'Grace days after a failed renewal', kind: 'number' },
      { key: 'followerNotifyDailyCap', label: 'Follower alerts per shop per day', kind: 'number' },
      { key: 'maxItemsPerShop', label: 'Store items per shop (at most 10,000)', kind: 'number' },
      { key: 'bannerReachKm', label: 'Area banner reach (km)', kind: 'number', step: 0.5 },
      { key: 'placeMinShops', label: 'Live shops before a place is listed', kind: 'number' },
      {
        key: 'offerMaxDays',
        label: 'Longest an offer post can run (days, at most 366)',
        kind: 'number',
      },
      {
        key: 'offerPurgeDays',
        label: 'Days after a post ends before its photos are deleted (Insights keeps the numbers)',
        kind: 'number',
      },
    ],
  },
  {
    slug: 'feed',
    title: 'Feed ranking',
    about: 'How distance, age and priority ranking order the posts in the feed.',
    fields: [
      {
        key: 'feedDistanceKm',
        label: 'Score halves at this distance (km)',
        kind: 'number',
        step: 0.5,
      },
      { key: 'feedFreshnessDays', label: 'Score halves after (days)', kind: 'number', step: 0.5 },
      { key: 'feedPremiumBoost', label: 'Priority ranking boost (×)', kind: 'number', step: 0.1 },
    ],
  },
  {
    slug: 'events',
    title: 'Paid events',
    about: 'What one event post costs and how long it can show.',
    fields: [
      {
        key: 'eventPrice',
        label: 'Price per event (₹, excl. GST; 0 = not on sale)',
        kind: 'rupees',
      },
      { key: 'eventMaxDays', label: 'Longest an event post can show (days)', kind: 'number' },
    ],
  },
  {
    slug: 'queues',
    title: 'Extra queues',
    about: 'What shops pay for more appointment queues than their package has.',
    fields: [
      {
        key: 'queuePackPriceMonthly',
        label: 'Price of each +5 queues a month (₹, excl. GST; 0 = not on sale)',
        kind: 'rupees',
      },
    ],
  },
  {
    slug: 'creators',
    title: 'Creator programme',
    about: 'The three stages, who can apply, coins and codes, reels and reel requests.',
    fields: [
      { key: 'creatorsEnabled', label: 'Stage 1: applications and creator reels', kind: 'switch' },
      { key: 'creatorCodesEnabled', label: 'Stage 2: sign-up codes and coins', kind: 'switch' },
      { key: 'reelRequestsEnabled', label: 'Stage 3: reel requests from shops', kind: 'switch' },
      { key: 'creatorMinSubscribers', label: 'Minimum subscribers', kind: 'number' },
      { key: 'creatorReapplyDays', label: 'Days before re-applying', kind: 'number' },
      {
        key: 'screenshotRetentionDays',
        label: 'Keep screenshots (days after decision)',
        kind: 'number',
      },
      {
        key: 'shopReferralCommissionPercent',
        label: "Creator's share of a referred shop's first payment (%, excl. GST; 0 = none)",
        kind: 'number',
        step: 0.01,
      },
      { key: 'coinsPerSignup', label: 'Coins per code sign-up', kind: 'number' },
      { key: 'coinValuePaise', label: 'One coin is worth (paise)', kind: 'number' },
      { key: 'codeSignupWindowDays', label: 'Days after sign-up to enter a code', kind: 'number' },
      {
        key: 'pointsWindowDays',
        label: 'Points count sign-ups of the last (days)',
        kind: 'number',
      },
      { key: 'reelDistanceKm', label: 'Reel score halves at (km)', kind: 'number', step: 0.5 },
      {
        key: 'reelFreshnessDays',
        label: 'Reel score halves after (days)',
        kind: 'number',
        step: 0.5,
      },
      { key: 'reelsPerCreatorPerPage', label: 'Reels of one creator per page', kind: 'number' },
      { key: 'reelRequestMaxOpen', label: 'Open reel requests per shop', kind: 'number' },
      { key: 'reelRequestMaxDays', label: 'A reel request ends within (days)', kind: 'number' },
    ],
  },
];
