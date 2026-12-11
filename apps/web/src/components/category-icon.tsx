import { cn } from '@adsapp/ui';
import {
  BookOpen,
  Cake,
  Footprints,
  Gem,
  type LucideIcon,
  Pill,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Store,
  Utensils,
  Wrench,
} from 'lucide-react';

/** Category.icon holds a lucide icon name (backend seed). */
const ICONS: Record<string, LucideIcon> = {
  'shopping-basket': ShoppingBasket,
  utensils: Utensils,
  cake: Cake,
  shirt: Shirt,
  footprints: Footprints,
  smartphone: Smartphone,
  sparkles: Sparkles,
  pill: Pill,
  sofa: Sofa,
  gem: Gem,
  'book-open': BookOpen,
  wrench: Wrench,
};

/** Soft tints like the prototype's category circles; picked by name so they stay stable. */
const TINTS = [
  'bg-[#ffe9d6] text-[#b45309]',
  'bg-[#ffe1e1] text-[#c62a2f]',
  'bg-[#ffe3f7] text-[#a3127a]',
  'bg-[#fff4cc] text-[#8a6100]',
  'bg-[#efe3ff] text-[#6d28d9]',
  'bg-[#e6ecff] text-primary-ink',
  'bg-success-soft text-[#0b7a37]',
  'bg-[#e0f4f7] text-[#0e7490]',
];

export function categoryTint(key: string): string {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length]!;
}

export function CategoryIcon({
  icon,
  slug,
  className,
  iconClassName,
}: {
  icon: string | null;
  slug: string;
  className?: string;
  iconClassName?: string;
}) {
  const Icon = (icon && ICONS[icon]) || Store;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        categoryTint(slug),
        className,
      )}
    >
      <Icon className={cn('size-7', iconClassName)} aria-hidden strokeWidth={1.75} />
    </span>
  );
}
