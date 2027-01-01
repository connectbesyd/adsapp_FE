import { type AppointmentAvailability, type AppointmentStatus } from '@adsapp/shared';
import { addDays, type BadgeTone, todayIso } from '@adsapp/ui';
import { time } from '@/lib/format';

/** "Fri 19 Dec" for an India calendar date (YYYY-MM-DD). */
export function dayLabel(d: string, withWeekday = true): string {
  return new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    weekday: withWeekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

/** "9:45–10:30 AM": the window customers see, never the exact time. */
export function windowLabel(w: { from: string; to: string }): string {
  const a = time(w.from);
  const b = time(w.to);
  const [aT, aP] = a.split(' ');
  const [bT, bP] = b.split(' ');
  return aP === bP ? `${aT}–${bT} ${bP}` : `${a}–${b}`;
}

/**
 * The queue's name (a doctor, chair, counter) when it says more than the
 * shop's own name; null for the "Main" queue every shop started with.
 */
export function queueLabel(q: { name: string }, shopName: string): string | null {
  return q.name === 'Main' || q.name === shopName ? null : q.name;
}

/** "Available today", "Next: Fri, 2 Jan", "No tokens left": a doctor's or service's next free day. */
export function nextFree(q: AppointmentAvailability['queues'][number]): string {
  if (!q.bookable) return 'No tokens left';
  // An API from before 30 Dec 2026 doesn't say which day.
  if (!q.nextDate) return 'Tokens available';
  const today = todayIso();
  if (q.nextDate === today) return 'Available today';
  if (q.nextDate === addDays(today, 1)) return 'Available tomorrow';
  // Short, so it fits a tile on a small phone.
  return `Next: ${dayLabel(q.nextDate)}`;
}

export const STATUS: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Waiting for the shop', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  completed: { label: 'Done', tone: 'neutral' },
  no_show: { label: 'Missed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  rejected: { label: 'Not accepted', tone: 'danger' },
};
