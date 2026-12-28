'use client';

import { AlertCircle, AlignLeft, Check, Loader2, Minus, Plus, Search, X } from 'lucide-react';
import {
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { cn } from './cn';
import { typeInto, useVoiceSearch, VoiceButton } from './voice';

/*
 * Form kit v1 (21 Dec 2026): label on top with a Required / Optional tag, 52 px fields with
 * 14 px corners, typed text always 16 px (phones don't zoom), 12 px help text. Each state has an
 * icon or words as well as a colour: done = green tick, error = red (!) + what to fix,
 * checking = spinner + words, disabled = grey with the reason under it, read-only = dashed.
 */

/** The look of a bare field (no icon or add-on). Also used by DateTimeField / TimeSelect. */
export const fieldControl =
  'w-full h-13 rounded-field border border-field bg-surface px-4 text-base text-ink placeholder:text-muted/80 transition-[border-color,box-shadow] hover:border-line-strong/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-canvas disabled:text-muted aria-invalid:border-danger aria-invalid:ring-4 aria-invalid:ring-danger/10 [&[readonly]]:border-dashed [&[readonly]]:bg-subtle [&[readonly]]:focus:ring-0';

/** The box around a field that has an icon, add-on or trailing status; the input inside has no border. */
const shell =
  'group/field relative flex h-13 w-full items-stretch overflow-hidden rounded-field border border-field bg-surface transition-[border-color,box-shadow] hover:border-line-strong/70 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 has-[[aria-invalid=true]]:border-danger has-[[aria-invalid=true]]:ring-4 has-[[aria-invalid=true]]:ring-danger/10 has-disabled:cursor-not-allowed has-disabled:border-transparent has-disabled:bg-canvas has-[[readonly]]:border-dashed has-[[readonly]]:bg-subtle has-[[readonly]]:focus-within:ring-0';

const bare =
  'min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-muted/80 focus:outline-none disabled:cursor-not-allowed disabled:text-muted';

/** Green border once a field is known good (the "Done" state). */
const doneRing = 'border-success focus-within:border-success focus:border-success';

type Status = 'done' | 'checking';

/** Lets a Textarea with maxLength put its "62 / 160" count at the right of its Field's help line. */
const CountContext = createContext<((count: string | null) => void) | null>(null);

function Tag({ kind }: { kind: 'required' | 'optional' }) {
  return (
    <span
      className={cn(
        'rounded-md px-1.5 py-px text-[11px] leading-4 font-semibold',
        kind === 'required' ? 'bg-danger-soft text-danger' : 'bg-canvas text-muted',
      )}
    >
      {kind === 'required' ? 'Required' : 'Optional'}
    </span>
  );
}

/** "Shop name [Required]": the label row on its own, for groups that aren't one control (chips, photos). */
export function FieldLabel({
  children,
  required,
  optional,
  htmlFor,
  id,
  aside,
  className,
}: {
  children: ReactNode;
  required?: boolean;
  optional?: boolean;
  htmlFor?: string;
  id?: string;
  /** Right side of the row, e.g. "2 of 4". */
  aside?: ReactNode;
  className?: string;
}) {
  const Label = htmlFor ? 'label' : 'span';
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Label id={id} htmlFor={htmlFor} className="text-ink text-sm font-bold">
        {children}
      </Label>
      {required ? <Tag kind="required" /> : optional ? <Tag kind="optional" /> : null}
      {aside && (
        <span className="text-muted ml-auto text-xs font-semibold tabular-nums">{aside}</span>
      )}
    </div>
  );
}

/** Help text under a field (12 / Medium). */
export function FieldHint({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <p id={id} className={cn('text-muted text-xs leading-4 font-medium', className)}>
      {children}
    </p>
  );
}

/** Error text under a field: icon + what is wrong + how to fix it. */
export function FieldError({
  children,
  id,
  className,
}: {
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <p
      id={id}
      role="alert"
      className={cn(
        'text-danger flex items-start gap-1.5 text-xs leading-4 font-semibold',
        className,
      )}
    >
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export interface FieldProps {
  label?: ReactNode;
  /** Shown under the control when there is no error. Say what the field does for the person. */
  hint?: ReactNode;
  /** From the client check or the server's VALIDATION_FAILED issues. */
  error?: string;
  /** Shows the red "Required" tag. */
  required?: boolean;
  /** Shows the grey "Optional" tag. */
  optional?: boolean;
  /** Green "Strong enough" / "Code works" line, shown instead of the hint. */
  success?: ReactNode;
  /** Right of the help line, e.g. "62 / 160". */
  counter?: ReactNode;
  /** Right of the label row, e.g. "2 of 4". */
  aside?: ReactNode;
  className?: string;
  /** Render prop gets the id and aria props to spread on the control. */
  children: (props: {
    id: string;
    'aria-invalid'?: true;
    'aria-describedby'?: string;
  }) => ReactNode;
}

/** Label + control + hint or error, wired for screen readers. */
export function Field({
  label,
  hint,
  error,
  required,
  optional,
  success,
  counter,
  aside,
  className,
  children,
}: FieldProps) {
  const id = useId();
  const [autoCount, setAutoCount] = useState<string | null>(null);
  const shownCounter = counter ?? autoCount ?? undefined;
  const below = error ? 'error' : success ? 'success' : hint ? 'hint' : null;
  const describedBy = below ? `${id}-${below}` : undefined;
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      {label && (
        <FieldLabel
          htmlFor={id}
          id={`${id}-label`}
          required={required}
          optional={optional}
          aside={aside}
        >
          {label}
        </FieldLabel>
      )}
      <CountContext.Provider value={setAutoCount}>
        {children({
          id,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': describedBy,
        })}
      </CountContext.Provider>
      {(below || shownCounter !== undefined) && (
        <div className="-mt-0.5 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {error ? (
              <FieldError id={`${id}-error`}>{error}</FieldError>
            ) : success ? (
              <p
                id={`${id}-success`}
                className="text-success flex items-start gap-1.5 text-xs leading-4 font-semibold"
              >
                <Check className="mt-px size-3.5 shrink-0" aria-hidden />
                <span>{success}</span>
              </p>
            ) : hint ? (
              <FieldHint id={`${id}-hint`}>{hint}</FieldHint>
            ) : null}
          </div>
          {shownCounter !== undefined && (
            <span className="text-muted shrink-0 text-xs leading-4 font-medium tabular-nums">
              {shownCounter}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** The small tinted square that says what goes in a field (shop, phone, mail, lock…). */
function IconTile({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="bg-primary-soft text-primary-ink group-has-disabled/field:text-muted my-auto ml-2 flex size-9 shrink-0 items-center justify-center rounded-[10px] group-has-disabled/field:bg-transparent [&_svg]:size-[18px]"
    >
      {children}
    </span>
  );
}

function StatusIcon({ status }: { status?: Status }) {
  if (status === 'done')
    return <Check className="text-success my-auto mr-4 size-5 shrink-0" aria-label="Done" />;
  if (status === 'checking')
    return (
      <Loader2
        className="text-primary my-auto mr-4 size-5 shrink-0 animate-spin"
        aria-label="Checking"
      />
    );
  return null;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** A lucide icon in a tinted square at the start: says what goes in. */
  icon?: ReactNode;
  /** Something at the end: a unit ("per item"), a button (eye, copy, clear). */
  trailing?: ReactNode;
  /** done = green border + tick; checking = spinner (say "Checking code…" in the hint). */
  status?: Status;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, icon, trailing, status, ...rest },
  ref,
) {
  if (!icon && !trailing && !status) {
    return <input ref={ref} className={cn(fieldControl, className)} {...rest} />;
  }
  return (
    <div className={cn(shell, status === 'done' && doneRing, className)}>
      {icon && <IconTile>{icon}</IconTile>}
      <input
        ref={ref}
        className={cn(bare, icon ? 'pl-3' : 'pl-4', trailing || status ? 'pr-2' : 'pr-4')}
        {...rest}
      />
      {trailing && (
        <span className="text-muted my-auto mr-3 flex shrink-0 items-center text-sm">
          {trailing}
        </span>
      )}
      <StatusIcon status={status} />
    </div>
  );
});

/** Input with a fixed add-on at the start, e.g. "+91" or "₹" (grey segment, like the kit). */
export const PrefixInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { prefix: string; trailing?: ReactNode; status?: Status }
>(function PrefixInput({ prefix, className, trailing, status, ...rest }, ref) {
  return (
    <div className={cn(shell, status === 'done' && doneRing, className)}>
      <span
        aria-hidden
        className="border-field bg-subtle text-ink group-has-[[aria-invalid=true]]/field:border-danger/40 group-has-disabled/field:text-muted flex shrink-0 items-center border-r px-3.5 text-base font-semibold group-has-disabled/field:border-transparent"
      >
        {prefix}
      </span>
      <input ref={ref} className={cn(bare, 'px-3.5')} {...rest} />
      {trailing && (
        <span className="text-muted my-auto mr-3 flex shrink-0 items-center text-sm">
          {trailing}
        </span>
      )}
      <StatusIcon status={status} />
    </div>
  );
});

/** Mirror of PrefixInput: "%", "min", "km", "credits" after the number. */
export const SuffixInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { suffix: string; icon?: ReactNode }
>(function SuffixInput({ suffix, icon, className, ...rest }, ref) {
  return (
    <div className={cn(shell, className)}>
      {icon && <IconTile>{icon}</IconTile>}
      <input ref={ref} className={cn(bare, icon ? 'pl-3' : 'pl-4', 'pr-2')} {...rest} />
      <span aria-hidden className="text-muted my-auto mr-4 shrink-0 text-sm font-medium">
        {suffix}
      </span>
    </div>
  );
});

/**
 * Search box, the same look as the feed's search (22 Dec 2026): 40 px (the Events page size), white with a thin border,
 * 12 px corners, grey magnifier, blue ring while typing. Clear button when there's text, and the
 * feed's mic for voice search where the browser has one (`voice={false}` to leave it out,
 * `micDivider={false}` for the mic without the thin line before it).
 */
export const SearchInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
    onClear?: () => void;
    voice?: boolean;
    micDivider?: boolean;
  }
>(function SearchInput(
  { className, onClear, value, voice: withVoice = true, micDivider = true, ...rest },
  ref,
) {
  const hasText = typeof value === 'string' ? value.length > 0 : false;
  const own = useRef<HTMLInputElement | null>(null);
  const setRef = useCallback(
    (el: HTMLInputElement | null) => {
      own.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );
  const voice = useVoiceSearch(withVoice && !rest.disabled, (text) => typeInto(own.current, text));
  return (
    <div
      className={cn(
        'bg-surface border-line focus-within:ring-primary/50 relative flex h-10 w-full items-center rounded-[12px] border transition-shadow focus-within:ring-2',
        className,
      )}
    >
      <Search className="text-muted ml-4 size-5 shrink-0" aria-hidden />
      <input
        ref={setRef}
        type="search"
        value={value}
        className={cn(
          bare,
          'placeholder:text-muted h-full px-3 md:text-sm [&::-webkit-search-cancel-button]:hidden',
        )}
        {...rest}
      />
      {onClear && hasText && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className={cn(
            'text-muted hover:bg-subtle hover:text-ink flex size-8 shrink-0 items-center justify-center rounded-full',
            voice.supported ? 'mr-1' : 'mr-2',
          )}
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
      {voice.supported && <VoiceButton voice={voice} divider={micDivider} className="mr-1" />}
    </div>
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Defaults to the paragraph icon; pass `null` for a bare box. */
  icon?: ReactNode;
}

/**
 * Inside a Field, a Textarea with maxLength shows "62 / 160" at the right of the help line
 * (unless the Field was given its own `counter`). Read from the element itself, so it works with
 * register() as well as value/onChange, and catches reset() on the next render.
 */
function useLengthCount(maxLength: number | undefined, onInput: TextareaProps['onInput']) {
  const report = useContext(CountContext);
  const el = useRef<HTMLTextAreaElement | null>(null);
  const update = useCallback(() => {
    if (report && maxLength && el.current) report(`${el.current.value.length} / ${maxLength}`);
  }, [report, maxLength]);
  useLayoutEffect(update);
  useEffect(() => {
    if (report && maxLength) return () => report(null);
  }, [report, maxLength]);
  return {
    el,
    // React's own event, never addEventListener: that runs before React's onChange, so the count
    // redrew a value/onChange box with its old text and threw away what was typed (27 Dec 2026).
    onInput: ((e) => {
      onInput?.(e);
      update();
    }) as NonNullable<TextareaProps['onInput']>,
  };
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, rows = 4, icon = <AlignLeft />, onInput: onInputProp, ...rest },
  ref,
) {
  const { el: counted, onInput } = useLengthCount(rest.maxLength, onInputProp);
  const setRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      counted.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, counted],
  );
  if (!icon) {
    return (
      <textarea
        ref={setRef}
        rows={rows}
        className={cn(fieldControl, 'h-auto py-3.5 leading-6', className)}
        {...rest}
        onInput={onInput}
      />
    );
  }
  return (
    <div className={cn(shell, 'h-auto items-start', className)}>
      <span className="pt-2">
        <IconTile>{icon}</IconTile>
      </span>
      <textarea
        ref={setRef}
        rows={rows}
        className={cn(bare, 'self-stretch py-3.5 pr-4 pl-3 leading-6')}
        {...rest}
        onInput={onInput}
      />
    </div>
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { icon?: ReactNode }
>(function Select({ className, children, icon, ...rest }, ref) {
  if (!icon) {
    return (
      // `appearance-none` hides the native arrow, so `select-chevron` draws one (UX P1-12).
      <select
        ref={ref}
        className={cn(fieldControl, 'select-chevron appearance-none pr-10', className)}
        {...rest}
      >
        {children}
      </select>
    );
  }
  return (
    <div className={cn(shell, className)}>
      <IconTile>{icon}</IconTile>
      <select
        ref={ref}
        className={cn(bare, 'select-chevron h-full appearance-none pr-10 pl-3')}
        {...rest}
      >
        {children}
      </select>
    </div>
  );
});

/** Box drawn over the native checkbox so it matches the kit (rounded, blue when ticked). */
function CheckBox({
  inputRef,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { inputRef?: Ref<HTMLInputElement> }) {
  return (
    <span className="relative mt-px flex size-[22px] shrink-0">
      <input
        ref={inputRef}
        type="checkbox"
        className="peer border-line-strong bg-surface checked:border-primary checked:bg-primary focus-visible:outline-primary disabled:border-field disabled:bg-canvas aria-invalid:border-danger size-[22px] cursor-pointer appearance-none rounded-[7px] border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        {...rest}
      />
      <Check
        className="pointer-events-none absolute inset-0 m-auto size-4 text-white opacity-0 peer-checked:opacity-100"
        strokeWidth={3}
        aria-hidden
      />
    </span>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  /** One line under the label: what ticking it does. */
  description?: ReactNode;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, error, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = [error && `${inputId}-error`, description && `${inputId}-description`]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={inputId} className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5">
        <CheckBox
          inputRef={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          {...rest}
        />
        <span className="flex flex-col gap-0.5">
          <span className={cn('text-ink text-sm leading-5', description && 'font-bold')}>
            {label}
          </span>
          {description && (
            <span
              id={`${inputId}-description`}
              className="text-muted text-xs leading-4 font-medium"
            >
              {description}
            </span>
          )}
        </span>
      </label>
      {error && <FieldError id={`${inputId}-error`}>{error}</FieldError>}
    </div>
  );
});

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  /** Icon in a tinted square on the left (Delivery…). */
  icon?: ReactNode;
  /** `success`: solid green tile and a green track when on ("Taking delivery orders"). */
  tone?: 'primary' | 'success';
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  icon,
  tone = 'primary',
}: SwitchProps) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-1">
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span
            aria-hidden
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-[12px] [&_svg]:size-5',
              tone === 'success' ? 'bg-success text-white' : 'bg-primary-soft text-primary-ink',
            )}
          >
            {icon}
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <label htmlFor={id} className="text-ink text-sm font-bold">
            {label}
          </label>
          {description && (
            <span id={`${id}-description`} className="text-muted text-xs leading-4 font-medium">
              {description}
            </span>
          )}
        </div>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${id}-description` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          checked ? (tone === 'success' ? 'bg-success' : 'bg-primary') : 'bg-line-strong/60',
        )}
      >
        <span
          className={cn(
            'inline-block size-6 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-6' : 'translate-x-1',
          )}
        />
      </button>
    </div>
  );
}

/** A card of toggle or checkbox rows split by lines (the kit's Delivery list). */
export function OptionList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'divide-line border-line bg-surface divide-y rounded-[16px] border px-4 py-1',
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface RadioCardOption<T extends string | number> {
  value: T;
  title: ReactNode;
  description?: ReactNode;
  /** Bold line at the bottom, e.g. "₹1,999/month". */
  meta?: ReactNode;
  /** Pink pill on the top edge, e.g. "Most chosen". */
  badge?: ReactNode;
  disabled?: boolean;
}

/** Radio cards: when each option needs a sentence or a price. */
export function RadioCards<T extends string | number>({
  options,
  value,
  onChange,
  label,
  name,
  columns = 3,
  className,
  invalid,
}: {
  options: readonly RadioCardOption<T>[];
  value: T | undefined | null;
  onChange: (value: T) => void;
  /** Read out for the group when no visible label points at it. */
  label?: string;
  name?: string;
  columns?: 1 | 2 | 3;
  className?: string;
  invalid?: boolean;
}) {
  const auto = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-invalid={invalid || undefined}
      className={cn(
        'grid gap-3',
        columns === 3 ? 'sm:grid-cols-3' : columns === 2 ? 'sm:grid-cols-2' : 'grid-cols-1',
        className,
      )}
    >
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <label
            key={String(o.value)}
            className={cn(
              'bg-surface has-focus-visible:ring-primary/20 relative flex cursor-pointer gap-3 rounded-[16px] border p-4 transition-[border-color,box-shadow,background-color] has-focus-visible:ring-4',
              checked
                ? 'border-primary bg-primary-soft ring-primary ring-1'
                : 'border-field hover:border-line-strong/70',
              invalid && !checked && 'border-danger',
              o.disabled && 'cursor-not-allowed opacity-55',
            )}
          >
            {o.badge && (
              <span className="bg-accent-strong absolute -top-2.5 right-3 rounded-full px-2 py-0.5 text-[11px] font-bold text-white">
                {o.badge}
              </span>
            )}
            <input
              type="radio"
              name={name ?? auto}
              checked={checked}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                checked ? 'border-primary' : 'border-line-strong',
              )}
            >
              {checked && <span className="bg-primary size-2.5 rounded-full" />}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-ink text-base font-bold">{o.title}</span>
              {o.description && <span className="text-muted text-sm">{o.description}</span>}
              {o.meta && <span className="text-ink mt-1 text-sm font-bold">{o.meta}</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** "How many": − value + with optional one-tap presets under it. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  presets,
  id,
  className,
  ...aria
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  presets?: readonly number[];
  id?: string;
  className?: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
  'aria-label'?: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const btn =
    'flex w-14 shrink-0 items-center justify-center bg-subtle text-ink transition-colors hover:bg-canvas-hover disabled:cursor-not-allowed disabled:text-muted/60';
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className={cn(shell, 'max-w-80')}>
        <button
          type="button"
          className={cn(btn, 'border-field border-r')}
          aria-label="Less"
          disabled={value <= min}
          onClick={() => onChange(clamp(value - step))}
        >
          <Minus className="size-5" aria-hidden />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value === '' ? min : clamp(Number(e.target.value)))}
          className={cn(
            bare,
            '[appearance:textfield] text-center text-lg font-bold tabular-nums [&::-webkit-inner-spin-button]:appearance-none',
          )}
          {...aria}
        />
        <button
          type="button"
          className={cn(btn, 'border-field border-l')}
          aria-label="More"
          disabled={value >= max}
          onClick={() => onChange(clamp(value + step))}
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      {presets && presets.length > 0 && (
        <Presets
          options={presets.map((p) => ({ value: p, label: String(p) }))}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  );
}

/** Shortcuts first: one-tap common answers under a field (₹99 · ₹499 · ₹999). */
export function Presets<T extends string | number>({
  options,
  value,
  onChange,
  className,
}: {
  options: readonly { value: T; label: ReactNode }[];
  value?: T | null;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex h-9 min-w-14 items-center justify-center rounded-full border px-3.5 text-sm font-semibold transition-colors pointer-coarse:h-11',
              on
                ? 'border-primary bg-primary-soft text-primary-ink'
                : 'border-field bg-surface text-ink hover:bg-subtle',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
