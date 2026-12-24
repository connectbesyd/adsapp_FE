import { Loader2 } from 'lucide-react';
import { type ButtonHTMLAttributes, type ReactNode, forwardRef } from 'react';
import { cn } from './cn';

/*
 * Form kit v1 buttons. One blue (primary) button per screen. Pink (accent) only for deals:
 * coupons, scratch cards, offers. Destructive actions are red and say who or what
 * ("Remove Priya"). Name the action ("Save item"), never "Submit".
 */
const variants = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  /** "Use my location": a second action that still matters. */
  soft: 'bg-primary-soft text-primary-ink hover:bg-primary-soft-hover',
  /** "Save draft", "Cancel". */
  outline: 'border border-field bg-surface text-ink hover:bg-subtle',
  ghost: 'text-ink hover:bg-subtle',
  /** "Learn more →": reads as a link. */
  link: 'text-primary-ink hover:bg-primary-soft',
  /** "Remove Priya". */
  danger: 'bg-danger-strong text-white hover:bg-danger-hover',
  /** "Cancel at end of month": destructive but not final. */
  'danger-soft': 'border border-danger/35 bg-surface text-danger hover:bg-danger-soft',
  /** "Get coupon". */
  accent: 'bg-accent-strong text-white hover:bg-accent-hover',
  /** "Scratch now". */
  'accent-soft': 'bg-accent-soft text-accent-ink hover:bg-accent-soft-hover',
} as const;

/** Busy buttons keep their colour, a little lighter ("Saving…"); other disabled ones go grey ("All 3 logins used"). */
const busy = {
  primary: 'bg-primary/75 text-white',
  soft: 'bg-primary-soft text-primary-ink opacity-80',
  outline: 'border border-field bg-surface text-ink opacity-80',
  ghost: 'text-ink opacity-70',
  link: 'text-primary-ink opacity-70',
  danger: 'bg-danger-strong/75 text-white',
  'danger-soft': 'border border-danger/35 bg-surface text-danger opacity-80',
  accent: 'bg-accent-strong/75 text-white',
  'accent-soft': 'bg-accent-soft text-accent-ink opacity-80',
} as const;

const off = {
  primary: 'bg-canvas text-muted',
  soft: 'bg-canvas text-muted',
  outline: 'border border-line bg-surface text-muted',
  ghost: 'text-muted',
  link: 'text-muted',
  danger: 'bg-canvas text-muted',
  'danger-soft': 'border border-line bg-surface text-muted',
  accent: 'bg-canvas text-muted',
  'accent-soft': 'bg-canvas text-muted',
} as const;

/** Large 48 · Medium 40 · Small 32, all 12 px corners; touch screens get at least 44. */
const sizes = {
  sm: 'h-8 pointer-coarse:h-11 px-3 text-sm gap-1.5 rounded-[10px]',
  md: 'h-10 pointer-coarse:h-11 px-4 text-sm gap-2 rounded-control',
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
        'inline-flex shrink-0 items-center justify-center font-bold whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 select-none enabled:active:scale-[0.96] disabled:cursor-not-allowed motion-reduce:enabled:active:scale-100',
        loading ? busy[variant] : disabled ? off[variant] : variants[variant],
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
  /** outline = the kit's square 44 px edit / more button. */
  tone?: 'grey' | 'plain' | 'soft' | 'accent' | 'primary' | 'outline';
  size?: 'sm' | 'md';
}

const tones = {
  grey: 'bg-canvas text-ink hover:bg-canvas-hover',
  plain: 'text-ink hover:bg-subtle',
  soft: 'bg-primary-soft text-primary-ink hover:bg-primary-soft-hover',
  accent: 'bg-accent-strong text-white hover:bg-accent-hover',
  primary: 'bg-primary text-white hover:bg-primary-hover',
  outline: 'rounded-control border border-field bg-surface text-ink hover:bg-subtle',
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
