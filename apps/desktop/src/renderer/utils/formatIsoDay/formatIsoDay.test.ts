import { afterEach, describe, expect, it, vi } from 'vitest';
import * as utils from '../index.ts';
import { formatIsoDay } from './formatIsoDay.ts';

// formatIsoDay: a day as YYYY-MM-DD from its local date parts, the form of
// Today an AccountDraft carries. A day is a Date at local midnight.

// Time zones east of Greenwich, where a local midnight is still the day before
// in UTC.
const EAST_OF_GREENWICH = ['Europe/Berlin', 'Asia/Tokyo', 'Pacific/Kiritimati'];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('formatIsoDay', () => {
  it('writes the design day as "2026-10-26"', () => {
    expect(formatIsoDay(new Date(2026, 9, 26))).toBe('2026-10-26');
  });

  it('pads a single-digit month and day with a zero', () => {
    expect(formatIsoDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('writes December the 31st as "2026-12-31"', () => {
    expect(formatIsoDay(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it.each(EAST_OF_GREENWICH)(
    'keeps a local midnight in %s on the same day',
    (zone) => {
      vi.stubEnv('TZ', zone);
      const midnight = new Date(2026, 9, 26);
      // The zone took effect: in UTC this midnight is still the 25th.
      expect(midnight.getUTCDate()).toBe(25);

      expect(formatIsoDay(midnight)).toBe('2026-10-26');
    },
  );

  it('is re-exported by the barrel', () => {
    expect(utils.formatIsoDay).toBe(formatIsoDay);
  });
});
