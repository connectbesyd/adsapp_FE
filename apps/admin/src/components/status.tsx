import { PLAN_LEVEL_NAMES, type PlanCode, type ShopStatus, type SubscriptionStatus } from '@adsapp/shared';
import { Badge, type BadgeTone } from '@adsapp/ui';

const SHOP: Record<ShopStatus, [string, BadgeTone]> = {
  setting_up: ['Setting up', 'neutral'],
  going_live: ['Going live', 'warning'],
  live: ['Live', 'success'],
  paused: ['Paused', 'danger'],
  suspended: ['Suspended', 'danger'],
};

export function ShopStatusBadge({ status }: { status: ShopStatus }) {
  const [label, tone] = SHOP[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const SUB: Record<SubscriptionStatus, [string, BadgeTone]> = {
  pending: ['Pending', 'neutral'],
  active: ['Active', 'success'],
  past_due: ['Payment failed', 'danger'],
  cancelled: ['Cancelled', 'warning'],
  expired: ['Expired', 'neutral'],
};

export function SubscriptionBadge({ status }: { status: SubscriptionStatus }) {
  const [label, tone] = SUB[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function PlanBadge({ plan }: { plan: PlanCode }) {
  return <Badge tone={plan === 'premium' ? 'solid' : plan === 'free' ? 'neutral' : 'primary'}>{PLAN_LEVEL_NAMES[plan]}</Badge>;
}
