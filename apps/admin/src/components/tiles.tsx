import { Avatar, Card, cn } from '@adsapp/ui';
import Link from 'next/link';
import { type ComponentProps, type ReactNode } from 'react';
import { type AppIcon } from './icons';

/** One number with its icon, as on the shop dashboard's home. With `href` the whole tile opens that page. */
export function StatTile({ label, value, icon: Icon, sub, href, tone }: { label: string; value: ReactNode; icon: AppIcon; sub?: ReactNode; href?: string; tone?: 'danger' | 'warning' }) {
  return (
    <Card className={cn('relative flex h-full flex-col gap-1 p-4', href && 'hover:bg-subtle transition-colors')}>
      <span className="text-muted flex items-start justify-between gap-2 text-sm font-medium">
        {href ? (
          <Link href={href} className="after:rounded-card after:absolute after:inset-0">
            {label}
          </Link>
        ) : (
          label
        )}
        <Icon className={cn('size-5', tone === 'danger' ? 'text-danger' : tone === 'warning' ? 'text-warning' : 'text-primary-ink')} aria-hidden />
      </span>
      <span className={cn('text-2xl font-bold break-words tabular-nums', tone === 'danger' && 'text-danger', tone === 'warning' && 'text-warning')}>{value}</span>
      {sub && <span className="text-muted text-xs">{sub}</span>}
    </Card>
  );
}

/** The blue card on top of a page: a small label, a headline and numbers (the shop's Insights page). */
export function Hero({ eyebrow, title, tiles = 4, children }: { eyebrow: ReactNode; title?: ReactNode; tiles?: 3 | 4; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 bg-gradient-to-br from-[#4a6dff] to-[#2349e0] p-4 text-white shadow-sm max-sm:-mx-3 sm:gap-5 sm:rounded-[20px] sm:p-6">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-bold tracking-wide text-white/80 uppercase">{eyebrow}</p>
        {title && <h2 className="text-xl leading-tight font-extrabold break-words sm:text-[26px]">{title}</h2>}
      </div>
      <div className={cn('grid grid-cols-2 gap-2.5 sm:gap-3', tiles === 4 ? 'lg:grid-cols-4' : 'sm:grid-cols-3 max-sm:[&>*:first-child]:col-span-2')}>{children}</div>
    </section>
  );
}

export function HeroTile({
  label,
  value,
  note,
  sub,
  icon: Icon,
  href,
  children,
  ...pointer
}: {
  label: string;
  value: ReactNode;
  /** Small text beside the value. */
  note?: ReactNode;
  sub?: ReactNode;
  icon: AppIcon;
  href?: string;
  /** Under the numbers, at the bottom of the tile: a graph. */
  children?: ReactNode;
} & Pick<ComponentProps<'div'>, 'onPointerMove' | 'onPointerLeave'>) {
  return (
    <div {...pointer} className={cn('relative flex min-w-0 flex-col gap-1 rounded-[14px] border border-white/20 bg-white/12 p-3 sm:p-4', href && 'transition-colors hover:bg-white/20')}>
      <span className="flex items-start justify-between gap-2 text-sm font-semibold text-white/85">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-[14px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-white">
            {label}
          </Link>
        ) : (
          label
        )}
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span className="min-w-0 text-2xl leading-tight font-extrabold break-words tabular-nums sm:text-[28px]">{value}</span>
        {note && <span className="text-xs font-semibold text-white/90">{note}</span>}
      </span>
      {sub && <span className="text-xs text-white/80">{sub}</span>}
      {children}
    </div>
  );
}

/** A list of cards: one column, two from 1536 px, so wide screens are used instead of stretching each card. */
export function CardGrid({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('grid grid-cols-1 items-start gap-4 2xl:grid-cols-2 2xl:[&>*:only-child]:col-span-2', className)}>{children}</div>;
}

/** Solid icon in a light blue square. */
export function IconTile({ icon: Icon, className }: { icon: AppIcon; className?: string }) {
  return (
    <span aria-hidden className={cn('bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-[12px]', className)}>
      <Icon className="size-5" />
    </span>
  );
}

/** Icon, label and value on a detail page; put them in a <dl>. */
export function InfoRow({ icon, label, children, className }: { icon: AppIcon; label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 items-start gap-3', className)}>
      <IconTile icon={icon} />
      <div className="flex min-w-0 flex-1 flex-col">
        <dt className="text-muted text-xs font-medium">{label}</dt>
        <dd className="text-sm font-semibold break-words">{children}</dd>
      </div>
    </div>
  );
}

/** A person or shop at the start of a row: picture (or initials, of `initials` when the title isn't a name), title, one line under it. */
export function RowTitle({ name, sub, src, square, initials }: { name: string; sub?: ReactNode; src?: string | null; square?: boolean; initials?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={initials ?? name} src={src} size="sm" className={cn('size-11', square && 'rounded-[12px]')} />
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] leading-5 font-bold break-words">{name}</span>
        {sub && <span className="text-muted text-xs leading-4 font-normal break-words">{sub}</span>}
      </span>
    </span>
  );
}
