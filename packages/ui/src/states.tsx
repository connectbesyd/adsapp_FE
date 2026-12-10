import { AlertTriangle, Inbox, Loader2, RotateCw } from 'lucide-react';
import { type ReactNode } from 'react';
import { Button } from './button';
import { cn } from './cn';

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <div className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
        {icon ?? <Inbox className="size-6" aria-hidden />}
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {body && <p className="max-w-sm text-[15px] text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Shown when a request failed; keeps the user on the page with a retry. */
export function ErrorState({
  title = 'Something went wrong',
  body = 'Check your connection and try again.',
  onRetry,
  className,
}: {
  title?: string;
  body?: ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}
    >
      <div className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <AlertTriangle className="size-6" aria-hidden />
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="max-w-sm text-[15px] text-muted">{body}</p>
      {onRetry && (
        <Button variant="outline" leftIcon={<RotateCw className="size-4" />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center justify-center', className)}>
      <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

const noticeTones = {
  info: 'bg-primary-soft text-primary-ink',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
} as const;

/** Inline banner: form-level server errors, plan notices, status reasons. */
export function Notice({
  tone = 'info',
  title,
  children,
  action,
  className,
  icon,
}: {
  tone?: keyof typeof noticeTones;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col gap-3 rounded-card px-4 py-3 sm:flex-row sm:items-center',
        noticeTones[tone],
        className,
      )}
    >
      <div className="flex flex-1 gap-3">
        {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
        <div className="flex flex-col gap-0.5">
          {title && <p className="font-semibold">{title}</p>}
          {children && <div className="text-sm leading-relaxed">{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
