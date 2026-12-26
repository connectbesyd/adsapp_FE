import { AlertTriangle, CheckCircle2, Info, Inbox, Loader2, RotateCw, XCircle } from 'lucide-react';
import { type ReactNode } from 'react';
import { Button } from './button';
import { cn } from './cn';

export function EmptyState({
  icon,
  art,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  /** A picture in place of the round icon, e.g. the mascot. */
  art?: ReactNode;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      {art ?? (
        <div className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
          {icon ?? <Inbox className="size-6" aria-hidden />}
        </div>
      )}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {body && <p className="max-w-sm text-sm text-muted">{body}</p>}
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
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="max-w-sm text-sm text-muted">{body}</p>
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
  /** "You won ₹50 off": deals only. */
  deal: 'border border-accent/25 bg-linear-to-r from-accent-soft to-surface text-accent-ink',
} as const;

const noticeIcons = {
  info: <Info className="size-5" aria-hidden />,
  success: <CheckCircle2 className="size-5" aria-hidden />,
  warning: <AlertTriangle className="size-5" aria-hidden />,
  danger: <XCircle className="size-5" aria-hidden />,
  deal: null,
} as const;

/**
 * Message (form kit): icon + title + one line + what to do. Inline banner for form-level
 * server errors, plan notices, status reasons. Every tone has an icon, so colour is never alone.
 */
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
  /** Replaces the tone's icon; pass `null` for none. */
  icon?: ReactNode;
  className?: string;
}) {
  const shown = icon === undefined ? noticeIcons[tone] : icon;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col gap-3 rounded-field px-4 py-3.5 sm:flex-row sm:items-center',
        noticeTones[tone],
        className,
      )}
    >
      <div className="flex flex-1 gap-3">
        {shown && (
          <span
            className={cn(
              'shrink-0',
              tone === 'deal'
                ? 'flex size-10 items-center justify-center rounded-[12px] bg-accent text-white [&_svg]:size-5'
                : 'mt-px',
            )}
          >
            {shown}
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          {title && <p className="font-bold">{title}</p>}
          {children && <div className={cn('text-sm leading-relaxed', title && 'opacity-90')}>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
