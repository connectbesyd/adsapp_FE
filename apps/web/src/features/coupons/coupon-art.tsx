import { type CouponDesign } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Crown, Scissors, Sparkles, Zap } from 'lucide-react';
import { TicketPercent, type AppIcon } from '@/components/solid-icons';
import { type CSSProperties } from 'react';

/**
 * The 5 coupon templates the app draws (decided 11 Dec 2026). The owner
 * picks one per post (`couponDesign`); it shows on a coupon-only post (no
 * photos) and on the scratch card of any coupon.
 */
interface Template {
  name: string;
  /** Small caps label at the top of the card. */
  tag: string;
  icon: AppIcon;
  /** Card background, border and text colour. */
  root: string;
  rootStyle?: CSSProperties;
  /** The big discount text. */
  discount: string;
  discountStyle?: CSSProperties;
  /** Title and shop name. */
  text: string;
  /** The perforation line between the body and the stub. */
  perforation: string;
  /** Decoration drawn behind the content. */
  decor?: React.ReactNode;
  /** The stub on the right. */
  stub: React.ReactNode;
}

const STRIPES: CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 10px, transparent 10px 22px), linear-gradient(135deg, #0b0b10, #1a1023)',
};
const SPARKLES: CSSProperties = {
  backgroundImage:
    'radial-gradient(circle at 20% 30%, rgba(255,224,138,0.55) 0 1.5px, transparent 2px), radial-gradient(circle at 70% 60%, rgba(255,224,138,0.45) 0 1.5px, transparent 2px), radial-gradient(circle at 45% 85%, rgba(255,255,255,0.35) 0 1px, transparent 1.5px), linear-gradient(135deg, #ff7a18, #ff3d6e 55%, #c81d77)',
  backgroundSize: '38px 38px, 52px 52px, 29px 29px, 100% 100%',
};
const GOLD_TEXT: CSSProperties = {
  backgroundImage: 'linear-gradient(100deg, #c9973a, #fff1c1 45%, #e7bd5c 60%, #b8862d)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
};
const NEON_TEXT: CSSProperties = {
  color: '#ff00b3',
  textShadow: '0 0 6px rgba(255,0,179,0.85), 0 0 18px rgba(255,0,179,0.45)',
};
const BARCODE: CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(90deg, #111 0 2px, transparent 2px 4px, #111 4px 5px, transparent 5px 8px, #111 8px 11px, transparent 11px 13px)',
};

export const COUPON_TEMPLATES: Record<CouponDesign, Template> = {
  classic: {
    name: 'Classic',
    tag: 'Coupon',
    icon: TicketPercent,
    root: 'bg-primary text-white',
    discount: 'text-white',
    text: 'text-white',
    perforation: 'border-white/50',
    decor: (
      <>
        <span className="absolute -top-10 -right-10 size-40 rounded-full border-[18px] border-white/10" />
        <span className="absolute -bottom-14 left-1/3 size-32 rounded-full bg-white/5" />
      </>
    ),
    stub: (
      <span className="rotate-90 text-xs font-bold tracking-[0.3em] whitespace-nowrap uppercase opacity-80">
        Adsapp
      </span>
    ),
  },
  festive: {
    name: 'Festive',
    tag: 'Special offer',
    icon: Sparkles,
    root: 'text-white',
    rootStyle: SPARKLES,
    discount: 'text-[#ffe08a] drop-shadow-[0_2px_0_rgba(120,20,60,0.35)]',
    text: 'text-white',
    perforation: 'border-[#ffe08a]/70',
    decor: (
      <span className="absolute -top-6 -left-6 size-24 rounded-full bg-[#ffe08a]/20 blur-xl" />
    ),
    stub: <Sparkles className="size-7 text-[#ffe08a]" />,
  },
  paper: {
    name: 'Paper',
    tag: 'Cut-out coupon',
    icon: Scissors,
    // Fixed colours, not ink and primary-ink: those turn light in dark mode, but the paper stays cream.
    root: 'bg-[#fffdf7] text-[#111827] outline-2 -outline-offset-8 outline-dashed outline-[#111827]/60',
    discount: 'text-[#2349e0]',
    text: 'text-[#111827]',
    perforation: 'border-[#111827]/40',
    stub: <span className="h-3/5 w-8 opacity-80" style={BARCODE} />,
  },
  gold: {
    name: 'Gold',
    tag: 'Premium coupon',
    icon: Crown,
    root: 'bg-gradient-to-br from-[#0f1b3d] to-[#22356e] text-[#f3e3b5] ring-1 ring-inset ring-[#e7bd5c]/60',
    discount: '',
    discountStyle: GOLD_TEXT,
    text: 'text-[#f3e3b5]',
    perforation: 'border-[#e7bd5c]/60',
    decor: <span className="absolute inset-2 rounded-[10px] border border-[#e7bd5c]/30" />,
    stub: <Crown className="size-7 text-[#e7bd5c]" />,
  },
  neon: {
    name: 'Neon',
    tag: 'Flash deal',
    icon: Zap,
    root: 'text-white',
    rootStyle: STRIPES,
    discount: '',
    discountStyle: NEON_TEXT,
    text: 'text-white',
    perforation: 'border-[#d4ff3a]/70',
    stub: <Zap className="size-7 fill-[#d4ff3a] text-[#d4ff3a]" />,
  },
};

/** "₹100 OFF" → ["₹100", "off"], so the amount can be big and "off" smaller (always lower case). */
export function splitDiscount(label: string): [string, string | null] {
  const m = /^(.+?)\s+(off)$/i.exec(label.trim());
  return m ? [m[1]!, m[2]!.toLowerCase()] : [label, null];
}

/**
 * The short line under the amount: the title without the discount it starts
 * with ("₹100 off on bills above ₹999" → "on bills above ₹999"), else the title.
 */
export function couponLine(title: string | undefined, discountLabel: string): string | null {
  const t = title?.trim();
  if (!t) return null;
  const label = discountLabel.trim().toLowerCase();
  if (!t.toLowerCase().startsWith(label)) return t;
  const rest = t.slice(label.length).replace(/^[\s:,–—-]+/, '');
  return rest || null;
}

export function CouponArt({
  design = 'classic',
  discountLabel,
  title,
  shopName,
  size = 'card',
  notch = 'bg-surface',
  className,
}: {
  /** The owner's template; older cached feed items may lack it. */
  design?: CouponDesign;
  discountLabel: string;
  title?: string;
  shopName?: string;
  /** card: full width, the same in the feed and on the offer page; mini: a 4:5 thumbnail (lists, picker). */
  size?: 'card' | 'mini';
  /** Background class behind the card, so the notches look cut out. */
  notch?: string;
  className?: string;
}) {
  const t = COUPON_TEMPLATES[design] ?? COUPON_TEMPLATES.classic;
  const Icon = t.icon;

  if (size === 'mini') {
    return (
      <span
        aria-hidden
        style={t.rootStyle}
        className={cn(
          'relative flex aspect-[4/5] w-24 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-[8px] p-2 text-center sm:w-28',
          t.root,
          design === 'paper' && '-outline-offset-4',
          className,
        )}
      >
        <Icon className={cn('size-5 opacity-90', t.text)} />
        <span
          className={cn('line-clamp-3 text-sm leading-tight font-extrabold', t.discount)}
          style={t.discountStyle}
        >
          {discountLabel}
        </span>
        <span
          className={cn('absolute top-1/2 -left-2 size-4 -translate-y-1/2 rounded-full', notch)}
        />
        <span
          className={cn('absolute top-1/2 -right-2 size-4 -translate-y-1/2 rounded-full', notch)}
        />
      </span>
    );
  }

  const [amount, suffix] = splitDiscount(discountLabel);
  const line = couponLine(title, discountLabel);
  return (
    <div
      role="img"
      aria-label={`Coupon: ${discountLabel}${title ? `, ${title}` : ''}${shopName ? ` at ${shopName}` : ''}`}
      style={t.rootStyle}
      className={cn(
        'rounded-card relative flex min-h-44 overflow-hidden shadow-sm',
        t.root,
        className,
      )}
    >
      {t.decor && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {t.decor}
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 flex-col justify-between gap-4 py-5 pr-4 pl-5">
        <p className={cn('flex items-center gap-2 text-sm font-semibold', t.text)}>
          <Icon className="size-4" aria-hidden />
          {t.tag}
        </p>
        <div className="flex flex-col gap-1.5">
          <p className="flex flex-wrap items-baseline gap-x-2 break-words">
            <span
              className={cn(
                'text-[clamp(2.5rem,11vw,3.5rem)] leading-none font-extrabold',
                t.discount,
              )}
              style={t.discountStyle}
            >
              {amount}
            </span>
            {suffix && (
              <span className={cn('text-2xl font-bold', t.discount)} style={t.discountStyle}>
                {suffix}
              </span>
            )}
          </p>
          {line && (
            <p className={cn('line-clamp-2 text-base leading-snug font-medium', t.text)}>{line}</p>
          )}
        </div>
      </div>

      {/* Perforation with the cut-out notches. */}
      <div aria-hidden className={cn('relative w-0 border-l-2 border-dashed', t.perforation)}>
        <span className={cn('absolute -top-3 -left-3 size-6 rounded-full', notch)} />
        <span className={cn('absolute -bottom-3 -left-3 size-6 rounded-full', notch)} />
      </div>
      <div aria-hidden className={cn('relative flex w-16 items-center justify-center', t.text)}>
        {t.stub}
      </div>
    </div>
  );
}
