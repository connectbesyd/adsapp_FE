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
    <div className={cn('flex flex-wrap items-center gap-3 pt-4 sm:pt-0', className)}>
      {back && (
        <Link
          href={back.href}
          aria-label={back.label}
          className="bg-surface hover:bg-subtle flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
      )}
      {/* At least 12rem, so on a narrow phone the actions wrap below instead of squeezing the title. */}
      <div className="flex min-w-48 flex-1 flex-col">
        <h1 className="text-2xl font-semibold sm:text-[28px]">{title}</h1>
        {subtitle && <p className="text-muted text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
