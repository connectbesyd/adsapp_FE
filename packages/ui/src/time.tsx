'use client';

import { ChevronDown, Clock } from 'lucide-react';
import {
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn';
import { DateChoice, DateField, type DatePreset } from './date';
import { panelClass, portalTargetFor, useAnchoredPanel } from './popover';

/** "09:30" → "9:30 AM", "23:59" → "11:59 PM". The app shows 12-hour time everywhere (PRD §4). */
export function timeLabel(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

function timeOptions(stepMinutes: number, withEndOfDay: boolean): string[] {
  const out: string[] = [];
  for (let t = 0; t < 24 * 60; t += stepMinutes) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  }
  if (withEndOfDay && !out.includes('23:59')) out.push('23:59');
  return out;
}

export interface TimeSlotOption {
  value: string;
  /** "11:00 AM". */
  label: ReactNode;
  /** A second, small line: "4 tokens left". */
  sub?: ReactNode;
  /** Full / closed: drawn grey and struck out. */
  disabled?: boolean;
  /** Read out instead of the label, e.g. "9:30 AM, full". */
  ariaLabel?: string;
}

export interface TimeSlotsProps {
  options: readonly TimeSlotOption[];
  value: string | null;
  onChange: (value: string) => void;
  columns?: 2 | 3;
  /** Above the tiles: "Sun 20 Dec · tap a time". */
  caption?: ReactNode;
  /** Under the tiles: "Struck out = full". */
  legend?: ReactNode;
  'aria-label'?: string;
  /** Arrow keys pick the next time (a form) or only move to it (a drop-down: Enter picks). */
  pickOnArrow?: boolean;
  size?: 'md' | 'sm';
  className?: string;
}

/**
 * "Time slot" (form kit, 21 Dec 2026): a grid of time tiles, the chosen one solid blue, full ones
 * grey and struck out.
 */
export function TimeSlots({
  options,
  value,
  onChange,
  columns = 3,
  caption,
  legend,
  pickOnArrow = true,
  size = 'md',
  className,
  ...aria
}: TimeSlotsProps) {
  const grid = useRef<HTMLDivElement>(null);
  const firstOpen = options.findIndex((o) => !o.disabled);
  const chosen = options.findIndex((o) => o.value === value && !o.disabled);
  const tabIndexAt = chosen >= 0 ? chosen : firstOpen;

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const step =
      e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? columns : e.key === 'ArrowUp' ? -columns : 0;
    if (!step) return;
    e.preventDefault();
    let j = i + step;
    while (j >= 0 && j < options.length && options[j]!.disabled) j += step > 0 ? 1 : -1;
    const o = options[j];
    if (!o || o.disabled) return;
    grid.current?.querySelector<HTMLButtonElement>(`[data-slot="${j}"]`)?.focus();
    if (pickOnArrow) onChange(o.value);
  }

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      {caption && <p className="text-muted text-sm font-medium">{caption}</p>}
      <div
        ref={grid}
        role="radiogroup"
        aria-label={aria['aria-label']}
        className={cn('grid gap-2', columns === 2 ? 'grid-cols-2' : 'grid-cols-3')}
      >
        {options.map((o, i) => {
          const on = i === chosen;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              data-slot={i}
              data-value={o.value}
              aria-checked={on}
              aria-disabled={o.disabled || undefined}
              aria-label={o.ariaLabel}
              tabIndex={i === tabIndexAt ? 0 : -1}
              onClick={() => !o.disabled && onChange(o.value)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                'flex min-w-0 flex-col items-center justify-center rounded-xl border text-center font-bold tabular-nums transition-colors focus-visible:ring-primary/30 focus-visible:ring-4 focus-visible:outline-none',
                size === 'sm' ? 'px-1' : 'px-2',
                size === 'sm'
                  ? o.sub
                    ? 'min-h-12 py-1.5 text-[13px] leading-4'
                    : 'h-11 text-sm'
                  : o.sub
                    ? 'min-h-16 py-2 text-[15px]'
                    : 'h-13 text-[15px]',
                on
                  ? 'border-primary bg-primary text-white'
                  : o.disabled
                    ? 'border-line bg-canvas text-muted/70 cursor-not-allowed line-through'
                    : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-primary-soft/40',
              )}
            >
              <span className="max-w-full truncate">{o.label}</span>
              {o.sub && (
                <span
                  className={cn(
                    'max-w-full truncate font-semibold',
                    size === 'sm' ? 'text-[11px] leading-4' : 'text-xs',
                    on ? 'text-white/85' : 'text-muted',
                    o.disabled && 'line-through',
                  )}
                >
                  {o.sub}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {legend && <p className="text-muted text-xs font-medium">{legend}</p>}
    </div>
  );
}

export interface TimeSelectProps {
  /** `HH:mm` (24 h), or '' for none. */
  value: string;
  onChange: (value: string) => void;
  /** Minutes between times: 15 (default) or 30. */
  step?: number;
  /** Adds "11:59 PM" for "until the end of the day". */
  endOfDay?: boolean;
  /** Field text when no time is chosen. */
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  onBlur?: () => void;
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
}

/**
 * 12-hour time field (UX P1-15) that opens the form kit's time grid under it. A saved value off
 * the step (e.g. "16:43") stays in the grid.
 */
export const TimeSelect = forwardRef<HTMLButtonElement, TimeSelectProps>(function TimeSelect(
  { value, onChange, step = 15, endOfDay = false, placeholder = 'Pick a time', disabled, id: idProp, name, className, onBlur, ...aria },
  ref,
) {
  const uid = useId();
  const id = idProp ?? uid;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => trigger.current as HTMLButtonElement);

  const times = timeOptions(step, endOfDay);
  if (value && !times.includes(value)) times.push(value), times.sort();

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
    maxHeight: 320,
  });

  // Open on the chosen time (or 9 AM), in the middle of the list, with focus on it.
  useLayoutEffect(() => {
    if (!open || !pos) return;
    const at = value || '09:00';
    const el =
      panel.current?.querySelector<HTMLButtonElement>(`[data-value="${at}"]`) ??
      panel.current?.querySelector<HTMLButtonElement>('[data-value]');
    el?.scrollIntoView({ block: 'center' });
    el?.focus({ preventScroll: true });
  }, [open, pos !== null]); // eslint-disable-line react-hooks/exhaustive-deps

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
          'rounded-field border-field bg-surface text-ink hover:border-line-strong/70 focus-visible:border-primary focus-visible:ring-primary/15 disabled:bg-canvas disabled:text-muted flex h-13 w-full min-w-0 items-center gap-2 border pr-3 pl-4 text-left text-base tabular-nums transition-[border-color,box-shadow] focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:border-transparent',
          open && 'border-primary ring-primary/15 ring-4',
          invalid && 'border-danger ring-danger/10 ring-4',
          className,
        )}
      >
        <span id={valueId} className={cn('min-w-0 flex-1 truncate', !value && 'text-muted/80')}>
          {value ? timeLabel(value) : placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'size-[18px] shrink-0 transition-transform duration-150',
            open ? 'text-primary rotate-180' : 'text-muted',
          )}
        />
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label={aria['aria-label'] ?? 'Pick a time'}
            style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
            className={cn(panelClass, 'overscroll-contain overflow-y-auto p-2')}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                close(true);
              } else if (e.key === 'Tab') close(false);
            }}
          >
            <TimeSlots
              size="sm"
              pickOnArrow={false}
              aria-label={aria['aria-label'] ?? 'Time'}
              options={times.map((t) => ({ value: t, label: timeLabel(t) }))}
              value={value}
              onChange={(t) => {
                onChange(t);
                close(true);
              }}
            />
          </div>,
          portalTargetFor(trigger.current) ?? document.body,
        )}
    </>
  );
});

export interface DateTimeFieldProps {
  /** `YYYY-MM-DDTHH:mm` (local India time, like `datetime-local`), or ''. */
  value: string;
  onChange: (value: string) => void;
  /** Time used when only the date has been picked. */
  defaultTime?: string;
  /** Earliest date, `YYYY-MM-DD`. */
  min?: string;
  /**
   * Quick chips ("1 week", "2 weeks") with a "Pick" chip that opens the calendar (the form kit's
   * "Open until"). Values are `YYYY-MM-DDTHH:mm`; the time picker shows under them.
   */
  presets?: readonly { label: string; value: string }[];
  disabled?: boolean;
  id?: string;
  name?: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
  /** Read out for the time picker, e.g. "Start time". */
  timeLabel?: string;
  className?: string;
  onBlur?: () => void;
}

/**
 * A date (month calendar) and a 12-hour time side by side, with the same value as
 * `<input type="datetime-local">` (UX P1-5). The label's `id` goes to the date.
 */
export const DateTimeField = forwardRef<HTMLButtonElement, DateTimeFieldProps>(function DateTimeField(
  { value, onChange, defaultTime = '09:00', min, presets, disabled, timeLabel: timeAria = 'Time', className, onBlur, ...aria },
  ref,
) {
  const [day = '', time = ''] = value ? value.split('T') : [];
  const hhmm = time.slice(0, 5);
  const setDay = (d: string) => onChange(d ? `${d}T${hhmm || defaultTime}` : '');
  const timeField = (
    <TimeSelect
      aria-label={timeAria}
      aria-invalid={aria['aria-invalid']}
      value={hhmm}
      placeholder={day ? undefined : '--:--'}
      disabled={disabled || !day}
      endOfDay
      onBlur={onBlur}
      onChange={(t) => day && onChange(`${day}T${t}`)}
    />
  );

  if (presets) {
    const datePresets: DatePreset[] = presets.map((p) => ({ label: p.label, value: p.value.slice(0, 10) }));
    return (
      <DateChoice
        id={aria.id}
        aria-describedby={aria['aria-describedby']}
        presets={datePresets}
        value={day}
        min={min}
        disabled={disabled}
        className={className}
        onChange={(d) => {
          const p = presets.find((x) => x.value.slice(0, 10) === d);
          // A chip sets its own time the first time; after that the chosen time stays.
          onChange(p && !hhmm ? p.value : `${d}T${hhmm || p?.value.slice(11, 16) || defaultTime}`);
        }}
      >
        {day && (
          <div className="flex items-center gap-3">
            <span className="text-muted shrink-0 text-sm font-semibold">
              <Clock className="text-primary mr-1.5 inline size-4 align-[-3px]" aria-hidden />
              {timeAria}
            </span>
            <div className="w-40">{timeField}</div>
          </div>
        )}
      </DateChoice>
    );
  }

  return (
    <div className={cn('grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2', className)}>
      <DateField
        ref={ref}
        compact
        value={day}
        min={min}
        disabled={disabled}
        onBlur={onBlur}
        onChange={setDay}
        {...aria}
      />
      {timeField}
    </div>
  );
});
