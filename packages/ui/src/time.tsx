import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from './cn';
import { Input, Select } from './field';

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

export interface TimeSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange' | 'children'> {
  /** `HH:mm` (24 h), or '' for none. */
  value: string;
  onChange: (value: string) => void;
  /** Minutes between options: 15 (default) or 30. */
  step?: number;
  /** Adds "11:59 PM" for "until the end of the day". */
  endOfDay?: boolean;
  /** Shown as the empty option; without it there is no empty option. */
  placeholder?: string;
}

/**
 * 12-hour time picker with a value of `HH:mm` (UX P1-15). Native
 * `<input type="time">` shows 24-hour time on many phones; this always reads
 * "9:30 AM". A saved value off the step (e.g. "16:43") stays selectable.
 */
export const TimeSelect = forwardRef<HTMLSelectElement, TimeSelectProps>(function TimeSelect(
  { value, onChange, step = 15, endOfDay = false, placeholder, ...rest },
  ref,
) {
  const options = timeOptions(step, endOfDay);
  if (value && !options.includes(value)) options.push(value), options.sort();
  return (
    <Select ref={ref} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((t) => (
        <option key={t} value={t}>
          {timeLabel(t)}
        </option>
      ))}
    </Select>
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
 * A date input and a 12-hour time picker side by side, with the same value
 * as `<input type="datetime-local">` (UX P1-5). The label's `id` goes to the
 * date input.
 */
export const DateTimeField = forwardRef<HTMLInputElement, DateTimeFieldProps>(function DateTimeField(
  { value, onChange, defaultTime = '09:00', min, disabled, timeLabel: timeAria = 'Time', className, onBlur, ...aria },
  ref,
) {
  const [day = '', time = ''] = value ? value.split('T') : [];
  return (
    <div className={cn('grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2', className)}>
      <Input
        ref={ref}
        type="date"
        value={day}
        min={min}
        disabled={disabled}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value ? `${e.target.value}T${time.slice(0, 5) || defaultTime}` : '')}
        {...aria}
      />
      <TimeSelect
        aria-label={timeAria}
        aria-invalid={aria['aria-invalid']}
        value={time.slice(0, 5)}
        placeholder={day ? undefined : '--:--'}
        disabled={disabled || !day}
        endOfDay
        onBlur={onBlur}
        onChange={(t) => day && onChange(`${day}T${t}`)}
      />
    </div>
  );
});
