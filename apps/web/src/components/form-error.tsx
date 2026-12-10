import { Notice } from '@adsapp/ui';
import { AlertCircle } from 'lucide-react';
import { type FieldErrors } from 'react-hook-form';

/** The banner for `errors.root.server` (set by applyServerError). */
export function FormError({ errors }: { errors: FieldErrors }) {
  const message = errors.root?.server?.message;
  if (!message) return null;
  return (
    <Notice tone="danger" icon={<AlertCircle className="size-5" />}>
      {message}
    </Notice>
  );
}

/** Seconds → "0:42" for resend and lock countdowns. */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
