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
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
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

const avatarSizes = { xs: 'size-8 text-xs', sm: 'size-10 text-sm', md: 'size-12 text-base', lg: 'size-20 text-2xl', xl: 'size-28 text-3xl' } as const;

/** Round logo or photo; shows initials when there is no image. */
export function Avatar({
  src,
  name,
  size = 'md',
  className,
}: {
  src?: string | null;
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
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-semibold text-primary-ink',
        avatarSizes[size],
        className,
      )}
    >
      <Img src={src ?? undefined} className="size-full object-cover" fallback={<span aria-hidden>{initials || '?'}</span>} />
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-card bg-skeleton', className)} aria-hidden />;
}

/**
 * Save/Publish row for long forms. On phones it sticks above the bottom nav
 * (h-16, hidden from `lg`), so the main action is always in reach (UX P1-5).
 */
export function StickyActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'sticky bottom-16 z-20 flex gap-3 border-t border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:bottom-0 lg:rounded-card lg:border lg:p-4',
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
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-[15px] font-medium text-ink">{children}</dd>
    </div>
  );
}
