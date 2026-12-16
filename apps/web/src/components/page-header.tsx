import { cn } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { BackButton } from './back-button';

/**
 * Title row for pages: back button (on every page but the main tabs),
 * title, subtitle, actions. `back` sets where it goes when there is no
 * earlier page in this tab; `back={false}` hides it.
 */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string } | false;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3 pt-4 sm:pt-0', className)}>
      {back !== false && <BackButton fallback={back?.href} label={back?.label} />}
      {/* At least 12rem, so on a narrow phone the actions wrap below instead of squeezing the title. */}
      <div className="flex min-w-48 flex-1 flex-col">
        <h1 className="text-xl font-semibold sm:text-2xl">{title}</h1>
        {subtitle && <p className="text-muted text-sm">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
