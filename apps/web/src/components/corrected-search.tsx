import { cn } from '@adsapp/ui';

/**
 * Over a list whose search found nothing as typed, so the API searched for the
 * corrected spelling instead (`correctedTo`, 25 Dec 2026).
 */
export function CorrectedSearch({ to, className }: { to: string | undefined; className?: string }) {
  if (!to) return null;
  return (
    <p role="status" className={cn('text-muted px-1 pt-1 text-sm', className)}>
      No exact match. Showing results for <strong className="text-ink font-semibold">“{to}”</strong>
    </p>
  );
}
