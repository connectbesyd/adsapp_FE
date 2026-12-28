import { indiaClock, type ShopTimings, WEEKDAYS, type Weekday } from '@adsapp/shared';
import { clock, distance, plural } from '@/lib/format';

const DAY = 1440;
const WEEK = 7 * DAY;
const NOON = 720;
/** "Closes in 40 minutes" from an hour before closing. */
const CLOSING_SOON = 60;
/** About 24 km/h through town: farther than this can't be reached before closing. */
const METRES_PER_MINUTE = 400;

export const DAY_NAMES: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

interface Span {
  start: number;
  end: number;
}

function toMinutes(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  // The hours form saves "until the end of the day" as 11:59 PM.
  return h * 60 + m === DAY - 1 ? DAY : h * 60 + m;
}

/** "9 AM" for minutes since midnight; the end of a day is "midnight". */
function clockAt(minutes: number): string {
  const m = minutes === DAY ? DAY : minutes % DAY;
  return clock(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
}

/** The day's opening periods in order, in minutes since its midnight. Empty = closed. */
function rangesOf(timings: ShopTimings, day: Weekday): Span[] {
  if (timings.holidays.includes(day)) return [];
  return timings[day]
    .map((r) => ({ start: toMinutes(r.open), end: toMinutes(r.close) }))
    .sort((a, b) => a.start - b.start);
}

/** The week's opening periods in minutes since Monday 00:00, joined where one runs into the next. */
function weekSpans(timings: ShopTimings): Span[] {
  const spans: Span[] = [];
  WEEKDAYS.forEach((day, i) => {
    for (const r of rangesOf(timings, day)) {
      const last = spans.at(-1);
      if (last && last.end === i * DAY + r.start) last.end = i * DAY + r.end;
      else spans.push({ start: i * DAY + r.start, end: i * DAY + r.end });
    }
  });
  // Sunday night running on into Monday morning.
  const first = spans[0];
  const last = spans.at(-1);
  if (first && last && first !== last && first.start === 0 && last.end === WEEK) {
    last.end += first.end;
    spans.shift();
  }
  return spans;
}

/** After-midnight hours that belong to the evening before: "6 PM – 2 AM" is saved as two days. */
function nightEnd(timings: ShopTimings, dayIndex: number): number | null {
  const last = rangesOf(timings, WEEKDAYS[dayIndex % 7]!).at(-1);
  const next = rangesOf(timings, WEEKDAYS[(dayIndex + 1) % 7]!)[0];
  if (!last || last.start === 0 || last.end !== DAY) return null;
  return next && next.start === 0 && next.end <= NOON ? next.end : null;
}

/** A day's hours as people say them: ["9 AM – 1 PM", "4 PM – 9 PM"]; empty = closed. */
export function dayPeriods(timings: ShopTimings, day: Weekday): string[] {
  const i = WEEKDAYS.indexOf(day);
  const ranges = rangesOf(timings, day);
  if (nightEnd(timings, i + 6) !== null) ranges.shift();
  const runsTo = nightEnd(timings, i);
  return ranges.map((r, n) => {
    if (r.start === 0 && r.end === DAY) return '24 hours';
    const end = n === ranges.length - 1 && runsTo !== null ? runsTo : r.end;
    return `${clockAt(r.start)} – ${clockAt(end)}`;
  });
}

export interface DayGroup {
  label: string;
  days: Weekday[];
  periods: string[];
}

/** Days in a row with the same hours, together: "Monday to Friday", "Saturday", "Sunday". */
export function groupDays(timings: ShopTimings): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const day of WEEKDAYS) {
    const periods = dayPeriods(timings, day);
    const last = groups.at(-1);
    if (last && last.periods.join() === periods.join()) last.days.push(day);
    else groups.push({ label: '', days: [day], periods });
  }
  for (const g of groups) {
    const first = DAY_NAMES[g.days[0]!];
    const last = DAY_NAMES[g.days.at(-1)!];
    g.label =
      g.days.length === 1 ? first : `${first} ${g.days.length === 2 ? 'and' : 'to'} ${last}`;
  }
  return groups;
}

export interface HoursNow {
  state: 'open' | 'closing' | 'closed';
  title: string;
  line: string;
  /** How far through the opening (or the closed stretch) it is now, 0–1. */
  progress: number;
  /** The two ends of that stretch ("Sat 9 PM" once it is a day or longer); null = no open days. */
  ends: [string, string] | null;
}

/** 40 → "40 minutes", 80 → "1 hour 20 minutes", 640 → "11 hours", 3000 → "2 days". */
function duration(minutes: number, round: (n: number) => number): string {
  if (minutes < 60) return plural(minutes, 'minute');
  if (minutes < 120) return minutes === 60 ? '1 hour' : `1 hour ${plural(minutes - 60, 'minute')}`;
  if (minutes < 2 * DAY) return plural(round(minutes / 60), 'hour');
  return plural(round(minutes / DAY), 'day');
}

/** "Closes early on Saturdays." when most open days close later than this one. */
function closesEarly(spans: Span[], current: Span): string | null {
  const closeByDay = new Map<number, number>();
  for (const s of spans) {
    const day = Math.floor(s.start / DAY);
    closeByDay.set(day, s.end - day * DAY);
  }
  const closes = [...closeByDay.values()];
  const usual = closes.find((c) => closes.filter((x) => x === c).length > closes.length / 2);
  const day = Math.floor(current.start / DAY);
  // Before a lunch break the shop isn't closing for the day yet.
  const isLast = closeByDay.get(day) === current.end - day * DAY;
  return usual !== undefined && isLast && current.end - day * DAY < usual
    ? `Closes early on ${DAY_NAMES[WEEKDAYS[day]!]}s.`
    : null;
}

function closingLine(left: number, distanceM: number | null): string {
  if (distanceM === null) return 'Leave now to get there in time.';
  const away = `It’s ${distance(distanceM)} away`;
  return distanceM > left * METRES_PER_MINUTE
    ? `${away}, so you may be too late.`
    : `${away}, so leave now.`;
}

/** What the hours card says and draws at an instant (India time). */
export function hoursNow(timings: ShopTimings, at: Date, distanceM: number | null): HoursNow {
  const spans = weekSpans(timings);
  const { day, minutes } = indiaClock(at);
  const today = WEEKDAYS.indexOf(day);
  const now = today * DAY + minutes;

  if (spans.length === 0)
    return {
      state: 'closed',
      title: 'Closed',
      line: 'The shop has no open days right now.',
      progress: 0.5,
      ends: null,
    };
  if (spans.length === 1 && spans[0]!.end - spans[0]!.start === WEEK)
    return {
      state: 'open',
      title: 'Open 24 hours',
      line: 'Drop in any time.',
      progress: minutes / DAY,
      ends: ['12 AM', '12 AM'],
    };

  // Over a closed Sunday, "9 PM" and "9 AM" alone would read as one night: those get their day too.
  const ends = (from: number, length: number): [string, string] => {
    const name = (m: number) =>
      length < DAY ? '' : `${DAY_NAMES[WEEKDAYS[Math.floor((m % WEEK) / DAY)]!].slice(0, 3)} `;
    const label = (m: number) => `${name(m)}${clockAt(m % DAY)}`;
    return [label(from), label(from + length)];
  };

  for (const span of spans) {
    // A Sunday night runs past the end of the week, so Monday morning is looked up there too.
    const t = [now, now + WEEK].find((x) => x >= span.start && x < span.end);
    if (t === undefined) continue;
    const left = span.end - t;
    const progress = (t - span.start) / (span.end - span.start);
    if (left <= CLOSING_SOON)
      return {
        state: 'closing',
        title: `Closes in ${duration(left, Math.floor)}`,
        line: closingLine(left, distanceM),
        progress,
        ends: ends(span.start, span.end - span.start),
      };
    // The last minute it is open: midnight still belongs to the day before.
    const lastDay = Math.floor((now + left - 1) / DAY);
    const endsAt = span.end - Math.floor((span.end - 1) / DAY) * DAY;
    // "Open until 2 AM" is clearly tonight; anything later than that needs its day.
    const needsDay = lastDay - today > 1 || (lastDay - today === 1 && endsAt > NOON);
    const dayWord = lastDay - today === 1 ? 'tomorrow' : DAY_NAMES[WEEKDAYS[lastDay % 7]!];
    return {
      state: 'open',
      title: `Open until ${clockAt(endsAt)}${needsDay ? ` ${dayWord}` : ''}`,
      line: closesEarly(spans, span) ?? `You have ${duration(left, Math.floor)} to drop in.`,
      progress,
      ends: ends(span.start, span.end - span.start),
    };
  }

  const until = (minute: number) => (minute - now + 2 * WEEK) % WEEK;
  const next = spans.reduce((a, b) => (until(b.start) < until(a.start) ? b : a));
  const wait = until(next.start);
  const since = Math.min(...spans.map((s) => (now - s.end + 2 * WEEK) % WEEK));
  const daysAway = Math.floor((now + wait) / DAY) - today;
  const name = DAY_NAMES[WEEKDAYS[Math.floor(next.start / DAY)]!];
  const when =
    daysAway === 0 ? 'today' : daysAway === 1 ? 'tomorrow' : daysAway === 7 ? `next ${name}` : name;
  return {
    state: 'closed',
    title: `Opens ${clockAt(next.start % DAY)} ${when}`,
    line: `That’s in ${duration(wait, Math.round)}.`,
    progress: since / (since + wait),
    ends: ends(now - since + WEEK, since + wait),
  };
}

/**
 * The same for a day someone tapped: its hours, and the sun or moon where it is on that day at this
 * time of day. Today is `hoursNow`.
 */
export function hoursOn(timings: ShopTimings, day: Weekday, at: Date): HoursNow {
  const today = WEEKDAYS.indexOf(indiaClock(at).day);
  const ahead = (WEEKDAYS.indexOf(day) - today + 7) % 7;
  // India has no clock changes, so whole days later is the same time of day.
  const then = hoursNow(timings, new Date(at.getTime() + ahead * DAY * 60_000), null);
  const periods = dayPeriods(timings, day);
  if (periods.length === 0)
    return {
      ...then,
      title: `Closed on ${DAY_NAMES[day]}`,
      line: then.ends ? 'Tap another day to see its hours.' : then.line,
    };
  return {
    ...then,
    title: `Open on ${DAY_NAMES[day]}`,
    line: `${periods.join(', ')}. ${then.state === 'closed' ? 'Closed' : 'Open'} at this time of day.`,
  };
}

/** "Today 9 AM – 9 PM" (India time). */
export function todaysHours(timings: ShopTimings | null): string {
  if (!timings) return 'Hours not added';
  return `Today ${dayPeriods(timings, indiaClock(new Date()).day).join(', ') || 'Closed'}`;
}
