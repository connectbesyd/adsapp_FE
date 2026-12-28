import { DEFAULT_SHOP_TIMINGS, type ShopTimings, WEEKDAYS } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import { dayPeriods, groupDays, hoursNow, hoursOn } from './hours';

/** An India time; 21 Dec 2026 is a Monday. */
const at = (day: number, hhmm: string) => new Date(`2026-12-${day}T${hhmm}:00+05:30`);
const every = (...periods: [string, string][]): ShopTimings => ({
  ...(Object.fromEntries(
    WEEKDAYS.map((d) => [d, periods.map(([open, close]) => ({ open, close }))]),
  ) as Omit<ShopTimings, 'holidays'>),
  holidays: [],
});
const same = DEFAULT_SHOP_TIMINGS;
const mixed: ShopTimings = {
  ...same,
  sat: [{ open: '09:00', close: '18:00' }],
  holidays: ['sun'],
};

describe('hours card', () => {
  it('open: until when, and how long is left', () => {
    const now = hoursNow(same, at(27, '16:00'), null);
    expect(now).toMatchObject({
      state: 'open',
      title: 'Open until 9 PM',
      line: 'You have 5 hours to drop in.',
      ends: ['9 AM', '9 PM'],
    });
    expect(now.progress).toBeCloseTo(7 / 12);
  });

  it('never promises more time than is left', () => {
    expect(hoursNow(same, at(27, '15:10'), null).line).toBe('You have 5 hours to drop in.');
    expect(hoursNow(same, at(27, '19:40'), null).line).toBe(
      'You have 1 hour 20 minutes to drop in.',
    );
  });

  it('closing soon: the last hour, with the distance when it is known', () => {
    const now = (m: number | null) => hoursNow(same, at(27, '20:20'), m);
    expect(now(1900)).toMatchObject({
      state: 'closing',
      title: 'Closes in 40 minutes',
      line: 'It’s 1.9 km away, so leave now.',
    });
    expect(now(null).line).toBe('Leave now to get there in time.');
    expect(now(60_000).line).toBe('It’s 60 km away, so you may be too late.');
    expect(hoursNow(same, at(27, '20:00'), null).title).toBe('Closes in 1 hour');
    expect(hoursNow(same, at(27, '19:59'), null).state).toBe('open');
  });

  it('closed: when it opens next', () => {
    const night = hoursNow(same, at(27, '22:00'), null);
    expect(night).toMatchObject({
      state: 'closed',
      title: 'Opens 9 AM tomorrow',
      line: 'That’s in 11 hours.',
      ends: ['9 PM', '9 AM'],
    });
    expect(night.progress).toBeCloseTo(1 / 12);
    expect(hoursNow(same, at(27, '21:00'), null).state).toBe('closed');
    expect(hoursNow(same, at(28, '08:30'), null)).toMatchObject({
      title: 'Opens 9 AM today',
      line: 'That’s in 30 minutes.',
    });
    // Saturday evening, closed on Sunday.
    expect(hoursNow(mixed, at(26, '20:00'), null).title).toBe('Opens 9 AM Monday');
  });

  it('a day that closes earlier than most says so', () => {
    expect(hoursNow(mixed, at(26, '11:00'), null)).toMatchObject({
      title: 'Open until 6 PM',
      line: 'Closes early on Saturdays.',
    });
    expect(hoursNow(mixed, at(25, '11:00'), null).line).toBe('You have 10 hours to drop in.');
  });

  it('a lunch break counts as closed until the afternoon', () => {
    const lunch = every(['09:00', '13:00'], ['16:00', '21:00']);
    expect(hoursNow(lunch, at(23, '10:00'), null)).toMatchObject({
      title: 'Open until 1 PM',
      line: 'You have 3 hours to drop in.',
    });
    expect(hoursNow(lunch, at(23, '14:00'), null)).toMatchObject({
      title: 'Opens 4 PM today',
      ends: ['1 PM', '4 PM'],
    });
    expect(dayPeriods(lunch, 'mon')).toEqual(['9 AM – 1 PM', '4 PM – 9 PM']);
  });

  it('hours past midnight read as one evening, Sunday into Monday too', () => {
    const late = every(['00:00', '02:00'], ['18:00', '24:00']);
    expect(dayPeriods(late, 'mon')).toEqual(['6 PM – 2 AM']);
    for (const day of [23, 27])
      expect(hoursNow(late, at(day, '22:00'), null)).toMatchObject({
        title: 'Open until 2 AM',
        line: 'You have 4 hours to drop in.',
        ends: ['6 PM', '2 AM'],
      });
    expect(hoursNow(late, at(28, '01:30'), null).title).toBe('Closes in 30 minutes');
    expect(hoursNow(late, at(28, '03:00'), null)).toMatchObject({
      title: 'Opens 6 PM today',
      ends: ['2 AM', '6 PM'],
    });
  });

  it('until the end of the day is midnight; all day every day is 24 hours', () => {
    expect(hoursNow(every(['09:00', '23:59']), at(23, '20:00'), null).title).toBe(
      'Open until midnight',
    );
    expect(hoursNow(every(['00:00', '23:59']), at(23, '12:00'), null)).toMatchObject({
      title: 'Open 24 hours',
      progress: 0.5,
    });
    expect(dayPeriods(every(['00:00', '24:00']), 'wed')).toEqual(['24 hours']);
  });

  it('open round the clock up to a later day names that day', () => {
    const t: ShopTimings = {
      ...every(['00:00', '24:00']),
      sun: [{ open: '00:00', close: '21:00' }],
    };
    expect(hoursNow(t, at(26, '20:00'), null).title).toBe('Open until 9 PM tomorrow');
    expect(hoursNow(t, at(23, '20:00'), null).title).toBe('Open until 9 PM Sunday');
  });

  it('no open days, or one day a week', () => {
    expect(hoursNow({ ...same, holidays: [...WEEKDAYS] }, at(23, '12:00'), null)).toMatchObject({
      title: 'Closed',
      ends: null,
    });
    const wednesdays: ShopTimings = { ...same, holidays: WEEKDAYS.filter((d) => d !== 'wed') };
    expect(hoursNow(wednesdays, at(23, '22:00'), null)).toMatchObject({
      title: 'Opens 9 AM next Wednesday',
      line: 'That’s in 6 days.',
    });
  });

  it('a closed stretch of a day or more names the days at its ends', () => {
    // Sunday 11 PM: 29 of the 39 hours from Saturday 6 PM to Monday 9 AM.
    const now = hoursNow(mixed, at(27, '23:00'), null);
    expect(now.ends).toEqual(['Sat 6 PM', 'Mon 9 AM']);
    expect(now.progress).toBeCloseTo(29 / 39);
    // One night doesn't need them.
    expect(hoursNow(mixed, at(28, '23:00'), null).ends).toEqual(['9 PM', '9 AM']);
  });

  it('a tapped day: its hours, with the sun or moon at this time of day', () => {
    // It is Wednesday, 3 PM.
    const wed = at(23, '15:00');
    expect(hoursOn(mixed, 'sat', wed)).toMatchObject({
      state: 'open',
      title: 'Open on Saturday',
      line: '9 AM – 6 PM. Open at this time of day.',
      ends: ['9 AM', '6 PM'],
    });
    expect(hoursOn(mixed, 'sat', wed).progress).toBeCloseTo(6 / 9);
    // A day already past this week shows its next one.
    expect(hoursOn(mixed, 'mon', wed).progress).toBeCloseTo(6 / 12);
    expect(hoursOn(mixed, 'sun', wed)).toMatchObject({
      state: 'closed',
      title: 'Closed on Sunday',
      ends: ['Sat 6 PM', 'Mon 9 AM'],
    });
    expect(hoursOn(mixed, 'fri', at(23, '22:00'))).toMatchObject({
      state: 'closed',
      line: '9 AM – 9 PM. Closed at this time of day.',
    });
  });

  it('groups days in a row with the same hours', () => {
    expect(groupDays(same)).toHaveLength(1);
    expect(groupDays(mixed).map((g) => [g.label, g.periods.join()])).toEqual([
      ['Monday to Friday', '9 AM – 9 PM'],
      ['Saturday', '9 AM – 6 PM'],
      ['Sunday', ''],
    ]);
    expect(groupDays({ ...same, holidays: ['sat', 'sun'] })[1]!.label).toBe('Saturday and Sunday');
  });
});
