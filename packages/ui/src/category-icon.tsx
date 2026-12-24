import { cn } from './cn';
import { Img } from './img';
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

/**
 * The same category pictures everywhere, web and admin (25 Dec 2026: the owner asked for them
 * back after two days of solid blue icons). Category.icon holds a lucide icon name (backend seed). Each known name has
 * a 3D picture in `public/categories/<name>.webp` (Fluent Emoji 3D, MIT,
 * see LICENSE.txt there); the line icon is the fallback when the picture fails
 * or for a name without a picture.
 */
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
  store: Store,
};

/** Soft tints like the prototype's category circles; picked by name so they stay stable. */
const TINTS = [
  'bg-[#ffe9d6] text-[#b45309]',
  'bg-[#ffe1e1] text-[#c62a2f]',
  'bg-[#ffe7f9] text-[#b0008a]',
  'bg-[#fff4cc] text-[#8a6100]',
  'bg-[#efe3ff] text-[#6d28d9]',
  'bg-[#e0e7fd] text-primary-ink',
  'bg-success-soft text-[#0b7a37]',
  'bg-[#e0f4f7] text-[#0e7490]',
];

function categoryTint(key: string): string {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length]!;
}

export function CategoryIcon({
  icon,
  slug,
  className,
  iconClassName,
  plain,
}: {
  icon: string | null;
  slug: string;
  className?: string;
  iconClassName?: string;
  /** Just the picture, no tinted circle (rows of a category list). */
  plain?: boolean;
}) {
  const key = icon && ICONS[icon] ? icon : 'store';
  const Icon = ICONS[key] ?? Store;
  const line = <Icon className={cn('size-7', iconClassName)} aria-hidden strokeWidth={1.75} />;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        !plain && categoryTint(slug),
        className,
      )}
    >
      <Img
        src={`/categories/${key}.webp`}
        width={128}
        height={128}
        draggable={false}
        className={cn(
          'object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.12)]',
          plain ? 'size-full' : 'size-[62%]',
        )}
        fallback={line}
      />
    </span>
  );
}
