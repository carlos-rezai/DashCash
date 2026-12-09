import { describe, expect, it } from 'vitest';
import * as utils from '../index.ts';
import { formatDay } from './formatDay.ts';

// formatDay: the day of the month without a leading zero, the English short
// month as the prototype's store.js writes it (MONTHS in lib/store.js), and
// the year. A day is a Date at local midnight.

// store.js's MONTHS, in calendar order.
const STORE_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

describe('formatDay', () => {
  it('writes the design day as "26 Oct 2026"', () => {
    expect(formatDay(new Date(2026, 9, 26))).toBe('26 Oct 2026');
  });

  it('writes a single-digit day without a leading zero, and September as "Sep"', () => {
    expect(formatDay(new Date(2026, 8, 3))).toBe('3 Sep 2026');
  });

  it.each(STORE_MONTHS.map((month, monthIndex) => ({ month, monthIndex })))(
    'writes month $monthIndex as "$month"',
    ({ month, monthIndex }) => {
      expect(formatDay(new Date(2025, monthIndex, 15))).toBe(
        `15 ${month} 2025`,
      );
    },
  );

  it('is re-exported by the barrel', () => {
    expect(utils.formatDay).toBe(formatDay);
  });
});
