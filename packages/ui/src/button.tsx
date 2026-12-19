import { Loader2 } from 'lucide-react';
import { type ButtonHTMLAttributes, type ReactNode, forwardRef } from 'react';
import { cn } from './cn';

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-hover disabled:bg-primary/50',
  soft: 'bg-primary-soft text-primary-ink hover:bg-primary-soft-hover disabled:opacity-60',
  outline: 'border border-line bg-surface text-ink hover:bg-subtle disabled:opacity-60',
  ghost: 'text-ink hover:bg-subtle disabled:opacity-60',
  danger: 'bg-danger-strong text-white hover:bg-danger-hover disabled:opacity-60',
  'danger-soft': 'bg-danger-soft text-danger hover:bg-danger-soft-hover disabled:opacity-60',
  accent: 'bg-accent-strong text-white hover:bg-accent-hover disabled:opacity-60',
} as const;

const sizes = {
  sm: 'h-9 pointer-coarse:h-11 px-3 text-sm gap-1.5 rounded-[10px]',
  md: 'h-11 px-4 text-sm gap-2 rounded-control',
  lg: 'h-12 px-5 text-base gap-2 rounded-control',
} as const;

export type ButtonVariant = keyof typeof variants;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: keyof typeof sizes;
  loading?: boolean;
  block?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    block = false,
    leftIcon,
    rightIcon,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        // A short press-in on tap, so every button answers the finger (owner, 20 Dec 2026).
        'inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 select-none enabled:active:scale-[0.96] disabled:cursor-not-allowed motion-reduce:enabled:active:scale-100',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon buttons have no visible text. */
  label: string;
  tone?: 'grey' | 'plain' | 'soft' | 'accent' | 'primary';
  size?: 'sm' | 'md';
}

const tones = {
  grey: 'bg-canvas text-ink hover:bg-canvas-hover',
  plain: 'text-ink hover:bg-subtle',
  soft: 'bg-primary-soft text-primary-ink hover:bg-primary-soft-hover',
  accent: 'bg-accent-strong text-white hover:bg-accent-hover',
  primary: 'bg-primary text-white hover:bg-primary-hover',
} as const;

/** Round 44 px button, like the heart and share buttons in the prototype. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = 'grey', size = 'md', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full transition-[color,background-color,transform] duration-150 enabled:active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:enabled:active:scale-100',
        size === 'md' ? 'size-11' : 'size-9 pointer-coarse:size-11',
        tones[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
