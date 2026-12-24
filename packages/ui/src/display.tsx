import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';
import { Img } from './img';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-card bg-surface', className)} {...rest} />;
}

export function CardHeader({
  title,
  action,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 className="text-ink text-[17px] font-extrabold">{title}</h2>
      {action}
    </div>
  );
}

const badgeTones = {
  neutral: 'bg-canvas text-ink',
  primary: 'bg-primary-soft text-primary-ink',
  accent: 'bg-accent-strong text-white',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  solid: 'bg-primary text-white',
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Count bubble on nav items and the bell, e.g. "50". */
export function CountBadge({
  count,
  tone = 'accent',
  className,
}: {
  count: number;
  tone?: 'accent' | 'primary';
  className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-bold text-white',
        tone === 'accent' ? 'bg-accent-strong' : 'bg-primary',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

const avatarSizes = {
  xs: 'size-8 text-xs',
  sm: 'size-10 text-sm',
  md: 'size-12 text-base',
  lg: 'size-20 text-2xl',
  xl: 'size-28 text-3xl',
} as const;
/** CSS px each size shows at (xl grows to 144 px on the shop page), for the `sizes` hint. */
const avatarPx = { xs: 32, sm: 40, md: 48, lg: 80, xl: 144 } as const;

/** Round logo or photo with a light grey edge (16 Dec 2026), so a white logo still reads as a circle; initials when there is no image. */
export function Avatar({
  src,
  srcSet,
  name,
  size = 'md',
  className,
}: {
  src?: string | null;
  /** All sizes of the logo (`imageSrcSet`), so a 3× phone gets a sharp one. */
  srcSet?: string;
  name: string;
  size?: keyof typeof avatarSizes;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <span
      className={cn(
        'bg-primary-soft text-primary-ink ring-line relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ring-1',
        avatarSizes[size],
        className,
      )}
    >
      <Img
        src={src ?? undefined}
        srcSet={srcSet}
        sizes={srcSet ? `${avatarPx[size]}px` : undefined}
        className="size-full object-cover"
        fallback={<span aria-hidden>{initials || '?'}</span>}
      />
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('rounded-card bg-skeleton animate-pulse', className)} aria-hidden />;
}

/**
 * Save/Publish row for long forms. On phones it sticks above the bottom nav
 * (h-16, hidden from `lg`), so the main action is always in reach (UX P1-5).
 * With `viewportFit: 'cover'` that nav is 4rem plus the home-bar inset, so the
 * bar sits that much higher and needs no inset padding of its own. An app whose nav scrolls
 * away sets --bottom-bar on [data-action-bar] to the nav's height now.
 */
export function StickyActionBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      // Lets an app run the bar edge to edge on phones (the web app's globals.css).
      data-action-bar=""
      className={cn(
        'border-line bg-surface lg:rounded-card sticky bottom-[var(--bottom-bar,calc(4rem+env(safe-area-inset-bottom)))] z-20 flex gap-3 transition-[bottom] duration-200 ease-out motion-reduce:transition-none border-t p-3 lg:bottom-0 lg:border lg:p-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-line', className)} />;
}

/** Label + value pair for detail screens. */
export function KeyValue({
  label,
  children,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <dt className="text-muted text-sm">{label}</dt>
      <dd className="text-ink text-sm font-medium">{children}</dd>
    </div>
  );
}
