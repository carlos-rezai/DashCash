import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatIsoDay } from '../formatIsoDay/formatIsoDay.ts';
import * as utils from '../index.ts';
import { readIsoDay } from './readIsoDay.ts';

// readIsoDay: a day main sends as YYYY-MM-DD, as a Date at local midnight, the
// reverse of formatIsoDay.

// Local midnight of 2026-10-26 as an instant: the day before in UTC east of
// Greenwich, the same day west of it.
const MIDNIGHTS = [
  { zone: 'Europe/Berlin', instant: '2026-10-25T23:00:00.000Z' },
  { zone: 'Asia/Tokyo', instant: '2026-10-25T15:00:00.000Z' },
  { zone: 'Pacific/Kiritimati', instant: '2026-10-25T10:00:00.000Z' },
  { zone: 'America/New_York', instant: '2026-10-26T04:00:00.000Z' },
];

const DAYS = [
  { name: 'a day in summer time', text: '2026-07-15', date: [2026, 7, 15] },
  { name: 'a day in winter time', text: '2026-11-15', date: [2026, 11, 15] },
  { name: '1 January', text: '2026-01-01', date: [2026, 1, 1] },
  { name: '31 December', text: '2026-12-31', date: [2026, 12, 31] },
  { name: '29 February', text: '2028-02-29', date: [2028, 2, 29] },
];

function localDate(day: Date): number[] {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()];
}

function localTime(day: Date): number[] {
  return [
    day.getHours(),
    day.getMinutes(),
    day.getSeconds(),
    day.getMilliseconds(),
  ];
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('readIsoDay', () => {
  it.each(DAYS)(
    'reads $name at local midnight and back to its text',
    ({ text, date }) => {
      // A zone with summer time, whatever the machine's own zone is.
      vi.stubEnv('TZ', 'Europe/Berlin');

      const day = readIsoDay(text);

      expect(localDate(day)).toEqual(date);
      expect(localTime(day)).toEqual([0, 0, 0, 0]);
      expect(formatIsoDay(day)).toBe(text);
    },
  );

  it.each(MIDNIGHTS)(
    'reads the same day at local midnight in $zone',
    ({ zone, instant }) => {
      vi.stubEnv('TZ', zone);

      const day = readIsoDay('2026-10-26');

      expect(day.toISOString()).toBe(instant);
      expect(formatIsoDay(day)).toBe('2026-10-26');
    },
  );

  it('is re-exported by the barrel', () => {
    expect(utils.readIsoDay).toBe(readIsoDay);
  });
});
