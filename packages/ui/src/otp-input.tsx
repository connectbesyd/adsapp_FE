'use client';

import { forwardRef } from 'react';
import { cn } from './cn';

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  id?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  'aria-describedby'?: string;
}

/**
 * One real input (so paste, SMS autofill and screen readers work) drawn as
 * six boxes. Only digits are kept; the server checks the code.
 */
export const OtpInput = forwardRef<HTMLInputElement, OtpInputProps>(function OtpInput(
  { value, onChange, length = 6, id, disabled, autoFocus, invalid, ...aria },
  ref,
) {
  const digits = value.padEnd(length, ' ').slice(0, length).split('');
  const active = Math.min(value.length, length - 1);
  return (
    <div className="group relative w-full max-w-[360px]">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${length}, 1fr)` }} aria-hidden>
        {digits.map((d, i) => (
          <div
            key={i}
            className={cn(
              'flex h-13 items-center justify-center rounded-field border bg-surface text-xl font-bold text-ink transition-[border-color,box-shadow]',
              // Form kit: filled boxes go blue-edged, an error turns every box red.
              invalid ? 'border-danger ring-4 ring-danger/10' : d.trim() ? 'border-primary/60' : 'border-line-strong',
              !disabled &&
                i === active &&
                'group-focus-within:border-primary group-focus-within:ring-4 group-focus-within:ring-primary/15',
            )}
          >
            {d.trim()}
          </div>
        ))}
      </div>
      <input
        ref={ref}
        id={id}
        value={value}
        disabled={disabled}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={length}
        aria-invalid={invalid || undefined}
        aria-label={`${length}-digit code`}
        className="absolute inset-0 h-full w-full cursor-text rounded-field text-transparent caret-transparent outline-none"
        style={{ background: 'transparent', letterSpacing: '2.2em' }}
        {...aria}
      />
    </div>
  );
});
