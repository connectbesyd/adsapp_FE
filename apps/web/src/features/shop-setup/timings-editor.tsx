'use client';

import { DEFAULT_SHOP_TIMINGS, type ShopTimings, WEEKDAYS, type Weekday } from '@adsapp/shared';
import { Button, TimeSelect } from '@adsapp/ui';
import { Copy, Plus, X } from 'lucide-react';
import { type FieldErrors } from 'react-hook-form';

const DAY: Record<Weekday, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

/**
 * Opening hours per day (S-02 step 4), default 9 AM–9 PM. A closed day is
 * the weekly holiday. Up to 3 periods a day (a lunch break = 2 periods).
 * Rules (overlaps, close after open) are the shared shopTimingsSchema's.
 */
export function TimingsEditor({
  value,
  onChange,
  errors,
}: {
  value: ShopTimings;
  onChange: (t: ShopTimings) => void;
  errors?: FieldErrors<ShopTimings>;
}) {
  const set = (day: Weekday, ranges: ShopTimings[Weekday]) => onChange({ ...value, [day]: ranges });

  function toggleClosed(day: Weekday, closed: boolean) {
    const holidays = closed ? [...new Set([...value.holidays, day])] : value.holidays.filter((d) => d !== day);
    onChange({ ...value, holidays, [day]: closed ? [] : DEFAULT_SHOP_TIMINGS[day] });
  }

  function copyToAll(from: Weekday) {
    const next = { ...value };
    for (const d of WEEKDAYS) if (!value.holidays.includes(d)) next[d] = value[from].map((r) => ({ ...r }));
    onChange(next);
  }

  return (
    <div className="flex flex-col divide-y divide-line rounded-card border border-line">
      {WEEKDAYS.map((day) => {
        const closed = value.holidays.includes(day) || value[day].length === 0;
        const dayError = errors?.[day];
        const message = dayError && ('message' in dayError ? (dayError.message as string) : Array.isArray(dayError) ? dayError.map((e) => e?.close?.message ?? e?.open?.message ?? e?.message).find(Boolean) : undefined);
        return (
          <div key={day} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start">
            <div className="flex w-full items-center justify-between gap-3 sm:w-36 sm:pt-2">
              <span className="font-semibold">{DAY[day]}</span>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-5 accent-primary" checked={!closed} onChange={(e) => toggleClosed(day, !e.target.checked)} />
                Open
              </label>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              {closed ? (
                <p className="py-2 text-sm text-muted">Closed (weekly holiday)</p>
              ) : (
                value[day].map((r, i) => (
                  // On a 360 px phone the two pickers share the row and the remove button wraps below,
                  // instead of pushing past the card's edge.
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    {/* 12-hour pickers, like "9 AM – 9 PM" on the shop page (UX P1-15). */}
                    <TimeSelect
                      aria-label={`${DAY[day]} opens`}
                      aria-invalid={message ? true : undefined}
                      step={30}
                      value={r.open}
                      onChange={(t) => set(day, value[day].map((x, j) => (j === i ? { ...x, open: t } : x)))}
                      className="min-w-0 flex-1 basis-28 sm:w-auto sm:min-w-32 sm:flex-none sm:basis-auto"
                    />
                    <span className="text-muted">to</span>
                    <TimeSelect
                      aria-label={`${DAY[day]} closes`}
                      aria-invalid={message ? true : undefined}
                      step={30}
                      endOfDay
                      value={r.close === '24:00' ? '23:59' : r.close}
                      onChange={(t) => set(day, value[day].map((x, j) => (j === i ? { ...x, close: t } : x)))}
                      className="min-w-0 flex-1 basis-28 sm:w-auto sm:min-w-32 sm:flex-none sm:basis-auto"
                    />
                    {value[day].length > 1 && (
                      <button type="button" aria-label={`Remove ${DAY[day]} period ${i + 1}`} onClick={() => set(day, value[day].filter((_, j) => j !== i))} className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-subtle pointer-coarse:size-11 sm:ml-0">
                        <X className="size-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
              {message && <p role="alert" className="text-sm text-danger">{message}</p>}
              {!closed && (
                <div className="flex flex-wrap gap-x-4">
                  {value[day].length < 3 && (
                    <button type="button" onClick={() => set(day, [...value[day], { open: '16:00', close: '21:00' }])} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold whitespace-nowrap text-primary-ink hover:underline">
                      <Plus className="size-3.5" aria-hidden /> Add break
                    </button>
                  )}
                  {day === 'mon' && (
                    <Button variant="ghost" size="sm" leftIcon={<Copy className="size-3.5" />} onClick={() => copyToAll('mon')} className="h-auto min-h-11 px-0 text-primary-ink hover:bg-transparent hover:underline">
                      Same hours every open day
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
