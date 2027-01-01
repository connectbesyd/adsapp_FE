const IST = 'Asia/Kolkata';

/** ₹ amount from paise with Indian grouping: 5000 → "₹50", 1626536 → "₹16,265.36". */
export function rupees(paise: number): string {
  const r = paise / 100;
  const decimals = Number.isInteger(r) ? 0 : 2;
  return `₹${r.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: 2 })}`;
}

/** "14 Nov at 10:20 AM" (India time), like the prototype's card dates. */
export function dateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: IST });
  const time = d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST,
  });
  return `${date} at ${time.toUpperCase()}`;
}

/** "21 Nov 2026". */
/** "Sat, 21 Nov" in India time. */
export function weekdayDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: IST,
  });
}

/** "Tue, 22 Dec 2026". */
export function fullDate(iso: string): string {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString('en-IN', { ...o, timeZone: IST });
  return `${part({ weekday: 'short' })}, ${part({ day: 'numeric' })} ${part({ month: 'short' })} ${part({ year: 'numeric' })}`;
}

/** { month: "DEC", day: "22" } for a calendar tile (India time). */
export function monthDay(iso: string): { month: string; day: string } {
  const d = new Date(iso);
  return {
    month: d.toLocaleDateString('en-IN', { month: 'short', timeZone: IST }).toUpperCase(),
    day: d.toLocaleDateString('en-IN', { day: 'numeric', timeZone: IST }),
  };
}

export function date(iso: string, withYear = true): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
    timeZone: IST,
  });
}

/** "10:20 AM". */
export function time(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: IST,
    })
    .toUpperCase();
}

/** "09:00" → "9 AM", "21:30" → "9:30 PM". */
export function clock(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  if (h === 24) return 'midnight';
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`;
}

/** When a shop next opens or closes: "10 PM", "9:30 AM"; with its day when over a day away: "9 AM Mon". */
export function hoursChange(iso: string, now = Date.now()): string {
  const at = time(iso).replace(':00', '');
  if (Date.parse(iso) - now <= 86_400_000) return at;
  const day = new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', timeZone: IST });
  return `${at} ${day}`;
}

/** Days since 1970 on India's calendar (IST is UTC+5:30, no daylight saving). */
const istDay = (ms: number) => Math.floor((ms + 330 * 60_000) / 86_400_000);

/**
 * "Ends today", "Ends tomorrow", "Ends in 3 days", "Ended": counted in India
 * calendar days, not 24-hour blocks (an offer ending tomorrow at 9 AM, seen
 * tonight, ends tomorrow). An end at exactly midnight belongs to the day before.
 */
/**
 * "In 3 days", "Tomorrow", "Today", "Started 24 Dec": in India calendar days. An event has no end
 * of its own, only the days its post shows, so a past day never says "Ended".
 */
export function startsIn(startsAt: string, now = Date.now()): string {
  const days = istDay(new Date(startsAt).getTime()) - istDay(now);
  if (days < 0) return `Started ${date(startsAt, false)}`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function endsIn(iso: string, now = Date.now()): string {
  const end = new Date(iso).getTime();
  if (end - now <= 0) return 'Ended';
  const days = istDay(end - 1) - istDay(now);
  if (days <= 0) return 'Ends today';
  if (days === 1) return 'Ends tomorrow';
  return `Ends in ${days} days`;
}

/** "Just now", "5 min ago", "3 h ago", or a date. */
export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return date(iso, false);
}

/** 350 → "350 m", 2400 → "2.4 km". */
export function distance(metres: number): string {
  if (metres < 1000) return `${Math.max(50, Math.round(metres / 50) * 50)} m`;
  const km = metres / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** Great-circle distance in metres (the feed's distance is rounded for caching; PRD §2.3). */
export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "+919876543210" → "+91 98765 43210". */
export function phone(e164: string | null | undefined): string {
  if (!e164) return '';
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
}

/** The first part of a category name, for tight spots: "Grocery & Supermarket" → "Grocery". */
export function shortCategoryName(name: string): string {
  return name.split(/\s*[&,/]\s*/)[0]!.trim() || name;
}
