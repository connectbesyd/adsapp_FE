import { cn } from '@adsapp/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';

/** Title row for inner pages: optional back link, title, subtitle, actions. */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3 px-4 pt-4 sm:px-0 sm:pt-0', className)}>
      {back && (
        <Link
          href={back.href}
          aria-label={back.label}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface hover:bg-subtle"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="text-2xl font-semibold sm:text-[28px]">{title}</h1>
        {subtitle && <p className="text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
