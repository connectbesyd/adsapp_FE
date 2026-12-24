'use client';

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn';
import { panelClass, portalTargetFor, useAnchoredPanel } from './popover';

/*
 * Dates, to the owner's form kit (21 Dec 2026, "Open until"): quick chips with the date on the
 * chosen one ("1 week · 27 Dec"), a "Pick" chip that opens a month calendar, today tinted and the
 * chosen day solid blue. Values are India dates, `YYYY-MM-DD`, like `<input type="date">`.
 */

const IST = 'Asia/Kolkata';
const DAY_MS = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Today in India, `YYYY-MM-DD`. */
export function todayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: IST });
}

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** `YYYY-MM-DD` plus n days. */
export function addDays(iso: string, n: number): string {
  return toIso(new Date(asDate(iso).getTime() + n * DAY_MS));
}

function addMonths(iso: string, n: number): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, daysIn(ny, nm))).padStart(2, '0')}`;
}

/** "27 Dec" (this year) or "27 Dec 2027". */
export function shortDate(iso: string): string {
  const d = asDate(iso);
  const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return iso.slice(0, 4) === todayIso().slice(0, 4) ? base : `${base} ${d.getUTCFullYear()}`;
}

/** "Sun, 27 Dec" (this year) or "Sun, 27 Dec 2027". */
export function dateLabel(iso: string): string {
  return `${WEEKDAYS[asDate(iso).getUTCDay()]}, ${shortDate(iso)}`;
}

function spokenDate(iso: string): string {
  const d = asDate(iso);
  return `${WEEKDAYS_LONG[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

const clamp = (iso: string, min?: string, max?: string) =>
  min && iso < min ? min : max && iso > max ? max : iso;

export interface CalendarProps {
  /** `YYYY-MM-DD` or ''. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  /** Focus the chosen day (or today) when drawn: the calendar in a drop-down. */
  autoFocus?: boolean;
  /** Escape on a day (the drop-down closes). */
  onEscape?: () => void;
  className?: string;
}

/** A month of days: ‹ › for months, arrows / Page Up / Page Down / Home / End on the days. */
export function Calendar({ value, onChange, min, max, autoFocus, onEscape, className }: CalendarProps) {
  const today = todayIso();
  const start = clamp(value || today, min, max);
  const [focus, setFocus] = useState(start);
  const [month, setMonth] = useState(start.slice(0, 7));
  const moved = useRef(!!autoFocus);
  const grid = useRef<HTMLDivElement>(null);
  const headingId = useId();

  // A new value from outside (a quick chip) shows its month.
  useEffect(() => {
    if (!value) return;
    setFocus(value);
    setMonth(value.slice(0, 7));
  }, [value]);

  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus();
  }, [focus, month]);

  const [y = 0, m = 1] = month.split('-').map(Number);
  const first = asDate(`${month}-01`).getUTCDay();
  const count = daysIn(y, m);
  const canPrev = !min || month > min.slice(0, 7);
  const canNext = !max || month < max.slice(0, 7);
  const off = (iso: string) => (!!min && iso < min) || (!!max && iso > max);
  // Keep one day reachable by Tab even when the focused one is in another month.
  const tabDay = focus.slice(0, 7) === month ? focus : clamp(`${month}-01`, min, max);

  function go(next: string) {
    const to = clamp(next, min, max);
    moved.current = true;
    setFocus(to);
    setMonth(to.slice(0, 7));
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, iso: string) {
    const dow = asDate(iso).getUTCDay();
    const step: Record<string, () => string> = {
      ArrowLeft: () => addDays(iso, -1),
      ArrowRight: () => addDays(iso, 1),
      ArrowUp: () => addDays(iso, -7),
      ArrowDown: () => addDays(iso, 7),
      PageUp: () => addMonths(iso, -1),
      PageDown: () => addMonths(iso, 1),
      Home: () => addDays(iso, -dow),
      End: () => addDays(iso, 6 - dow),
    };
    if (e.key === 'Escape' && onEscape) {
      e.preventDefault();
      onEscape();
      return;
    }
    const f = step[e.key];
    if (!f) return;
    e.preventDefault();
    go(f());
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between pl-1">
        <p id={headingId} aria-live="polite" className="text-ink text-[15px] font-extrabold">
          {MONTHS_LONG[m - 1]} {y}
        </p>
        <div className="flex items-center">
          <button
            type="button"
            aria-label="Last month"
            disabled={!canPrev}
            onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))}
            className="text-muted hover:bg-subtle hover:text-ink flex size-9 items-center justify-center rounded-full disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="size-[18px]" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={!canNext}
            onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))}
            className="text-muted hover:bg-subtle hover:text-ink flex size-9 items-center justify-center rounded-full disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronRight className="size-[18px]" aria-hidden />
          </button>
        </div>
      </div>
      <div ref={grid} role="group" aria-labelledby={headingId} className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => (
          <abbr
            key={w}
            title={w}
            className="text-muted flex h-7 items-center justify-center text-xs font-bold no-underline"
          >
            {w[0]}
          </abbr>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={`b${i}`} aria-hidden />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const iso = `${month}-${String(i + 1).padStart(2, '0')}`;
          const on = iso === value;
          const isToday = iso === today;
          const disabled = off(iso);
          return (
            <button
              key={iso}
              type="button"
              data-day={iso}
              tabIndex={iso === tabDay ? 0 : -1}
              disabled={disabled}
              aria-pressed={on}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${spokenDate(iso)}${isToday ? ', today' : ''}`}
              onClick={() => onChange(iso)}
              onKeyDown={(e) => onKey(e, iso)}
              onFocus={() => setFocus(iso)}
              className={cn(
                'flex h-10 items-center justify-center rounded-xl text-[15px] font-semibold tabular-nums transition-colors focus-visible:ring-primary/40 focus-visible:ring-2 focus-visible:outline-none',
                on
                  ? 'bg-primary text-white'
                  : isToday
                    ? 'bg-primary-soft text-primary-ink font-bold'
                    : 'text-ink hover:bg-subtle',
                disabled && 'text-muted/40 cursor-not-allowed hover:bg-transparent',
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface DateFieldProps {
  /** `YYYY-MM-DD` or ''. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Shows "Clear" under the calendar (filters: "any date"). */
  clearable?: boolean;
  /** No icon tile: a calendar icon at the end instead (a date beside a time). */
  compact?: boolean;
  id?: string;
  name?: string;
  className?: string;
  onBlur?: () => void;
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
}

/** A date field that opens the month calendar under it. */
export const DateField = forwardRef<HTMLButtonElement, DateFieldProps>(function DateField(
  {
    value,
    onChange,
    min,
    max,
    placeholder = 'Pick a date',
    disabled,
    clearable,
    compact,
    id: idProp,
    name,
    className,
    onBlur,
    ...aria
  },
  ref,
) {
  const uid = useId();
  const id = idProp ?? uid;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => trigger.current as HTMLButtonElement);

  const close = useCallback(
    (focusTrigger: boolean) => {
      setOpen(false);
      if (focusTrigger) trigger.current?.focus();
      onBlur?.();
    },
    [onBlur],
  );
  const onOutside = useCallback(() => close(false), [close]);
  const { pos } = useAnchoredPanel({
    open,
    triggerRef: trigger,
    panelRef: panel,
    onOutside,
    minWidth: 300,
    maxWidth: 360,
    maxHeight: 420,
    needs: 380,
  });

  const today = todayIso();
  const todayOk = !(min && today < min) && !(max && today > max);
  const invalid = aria['aria-invalid'] === true || aria['aria-invalid'] === 'true';
  const valueId = `${id}-value`;
  const ownLabel = `${id}-own-label`;

  return (
    <>
      {aria['aria-label'] && (
        <span id={ownLabel} hidden>
          {aria['aria-label']}
        </span>
      )}
      <button
        ref={trigger}
        id={id}
        name={name}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${aria['aria-label'] ? ownLabel : `${id}-label`} ${valueId}`}
        aria-invalid={invalid || undefined}
        aria-describedby={aria['aria-describedby']}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          'rounded-field border-field bg-surface text-ink hover:border-line-strong/70 focus-visible:border-primary focus-visible:ring-primary/15 disabled:bg-canvas disabled:text-muted flex h-13 w-full min-w-0 items-center gap-3 border text-left text-base transition-[border-color,box-shadow] focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:border-transparent',
          compact ? 'pr-3.5 pl-4' : 'pr-4 pl-2',
          open && 'border-primary ring-primary/15 ring-4',
          invalid && 'border-danger ring-danger/10 ring-4',
          className,
        )}
      >
        {!compact && (
          <span
            aria-hidden
            className="bg-primary-soft text-primary-ink flex size-9 shrink-0 items-center justify-center rounded-[10px]"
          >
            <CalendarDays className="size-[18px]" />
          </span>
        )}
        <span id={valueId} className={cn('min-w-0 flex-1 truncate', !value && 'text-muted/80')}>
          {value ? dateLabel(value) : placeholder}
        </span>
        {compact ? (
          <CalendarDays aria-hidden className="text-muted size-[18px] shrink-0" />
        ) : (
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 transition-transform duration-150',
              open ? 'text-primary rotate-180' : 'text-muted',
            )}
          />
        )}
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label="Pick a date"
            style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
            className={cn(panelClass, 'gap-2 overflow-y-auto p-3')}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                close(true);
              }
            }}
          >
            <Calendar
              autoFocus
              value={value}
              min={min}
              max={max}
              onChange={(v) => {
                onChange(v);
                close(true);
              }}
              onEscape={() => close(true)}
            />
            {(clearable || todayOk) && (
              <div className="border-line flex items-center justify-between border-t pt-2">
                {clearable && value ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      close(true);
                    }}
                    className="text-muted hover:text-ink rounded-lg px-2 py-1.5 text-sm font-semibold"
                  >
                    Clear
                  </button>
                ) : (
                  <span />
                )}
                {todayOk && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(today);
                      close(true);
                    }}
                    className="text-primary-ink hover:bg-primary-soft rounded-lg px-2 py-1.5 text-sm font-bold"
                  >
                    Today
                  </button>
                )}
              </div>
            )}
          </div>,
          portalTargetFor(trigger.current) ?? document.body,
        )}
    </>
  );
});

export interface DatePreset {
  /** "1 week". The chosen chip adds its date: "1 week · 27 Dec". */
  label: string;
  /** `YYYY-MM-DD`. */
  value: string;
}

export interface DateChoiceProps {
  presets: readonly DatePreset[];
  /** `YYYY-MM-DD` or ''. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  pickLabel?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  /** Under the calendar, e.g. the end time. */
  children?: ReactNode;
}

/**
 * "Open until" (form kit): quick chips, then "Pick" opens the month calendar under them. The
 * chosen chip shows its date; a day picked on the calendar marks "Pick" as chosen.
 */
export function DateChoice({
  presets,
  value,
  onChange,
  min,
  max,
  pickLabel = 'Pick',
  disabled,
  id,
  className,
  children,
  ...aria
}: DateChoiceProps) {
  const custom = !!value && !presets.some((p) => p.value === value);
  const [open, setOpen] = useState(custom);
  const calId = useId();
  useEffect(() => {
    if (custom) setOpen(true);
  }, [custom]);

  const chip =
    'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-11';
  const chipOn = 'border-primary bg-primary-soft text-primary-ink';
  const chipOff = 'border-field bg-surface text-ink hover:bg-subtle';

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div
        role="group"
        aria-label={aria['aria-label']}
        aria-describedby={aria['aria-describedby']}
        className="flex flex-wrap gap-2"
      >
        {presets.map((p, i) => {
          const on = p.value === value;
          const off = (!!min && p.value < min) || (!!max && p.value > max);
          return (
            <button
              key={p.label}
              id={i === 0 ? id : undefined}
              type="button"
              aria-pressed={on}
              disabled={disabled || off}
              onClick={() => onChange(p.value)}
              className={cn(chip, on ? chipOn : chipOff)}
            >
              {p.label}
              {on && <span className="font-semibold"> · {shortDate(p.value)}</span>}
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={calId}
          aria-pressed={custom}
          aria-label={custom ? `${pickLabel}: ${dateLabel(value)}` : undefined}
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          className={cn(chip, custom ? chipOn : chipOff)}
        >
          <CalendarDays className="text-primary size-4" aria-hidden />
          {custom ? dateLabel(value) : pickLabel}
        </button>
      </div>
      {open && !disabled && (
        <div id={calId} className="border-line bg-surface w-full max-w-[22rem] rounded-2xl border p-3">
          <Calendar value={value} onChange={onChange} min={min} max={max} />
        </div>
      )}
      {children}
    </div>
  );
}
