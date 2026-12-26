import { PLAN_LEVEL_NAMES, type PlanCode, type ShopStatus, type SubscriptionStatus } from '@adsapp/shared';
import { Badge, type BadgeTone } from '@adsapp/ui';
import { type ReactNode } from 'react';

/** A status with a dot in its colour, as on the shop's Staff page. */
export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <Badge tone={tone}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </Badge>
  );
}

/** "partially_refunded" → "Partially refunded". */
export function words(code: string): string {
  const s = code.replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const SHOP: Record<ShopStatus, [string, BadgeTone]> = {
  setting_up: ['Setting up', 'neutral'],
  going_live: ['Going live', 'warning'],
  live: ['Live', 'success'],
  paused: ['Paused', 'danger'],
  suspended: ['Suspended', 'danger'],
};
export const SHOP_STATUS_OPTIONS = (Object.keys(SHOP) as ShopStatus[]).map((value) => ({ value, label: SHOP[value][0] }));

export function ShopStatusBadge({ status }: { status: ShopStatus }) {
  const [label, tone] = SHOP[status];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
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
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

export function PlanBadge({ plan }: { plan: PlanCode }) {
  return <Badge tone={plan === 'premium' ? 'solid' : plan === 'free' ? 'neutral' : 'primary'}>{PLAN_LEVEL_NAMES[plan]}</Badge>;
}
