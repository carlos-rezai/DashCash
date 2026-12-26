import { describe, expect, it } from 'vitest';
import { formatDay } from '../formatDay/formatDay.ts';
import * as utils from '../index.ts';
import { formatMonthName } from './formatMonthName.ts';

// formatMonthName: the English name of a day's month, in full ("September") or
// short ("Oct"), the short one as formatDay writes it. A day is a Date at local
// midnight.

// Both names of each month, in calendar order.
const MONTH_NAMES = [
  { long: 'January', short: 'Jan' },
  { long: 'February', short: 'Feb' },
  { long: 'March', short: 'Mar' },
  { long: 'April', short: 'Apr' },
  { long: 'May', short: 'May' },
  { long: 'June', short: 'Jun' },
  { long: 'July', short: 'Jul' },
  { long: 'August', short: 'Aug' },
  { long: 'September', short: 'Sep' },
  { long: 'October', short: 'Oct' },
  { long: 'November', short: 'Nov' },
  { long: 'December', short: 'Dec' },
].map((names, monthIndex) => ({
  ...names,
  day: new Date(2026, monthIndex, 1),
}));

describe('formatMonthName', () => {
  it.each(MONTH_NAMES)('writes the full name "$long"', ({ long, day }) => {
    expect(formatMonthName(day, 'long')).toBe(long);
  });

  it.each(MONTH_NAMES)(
    'writes the full name "$long" when no form is given',
    ({ long, day }) => {
      expect(formatMonthName(day)).toBe(long);
    },
  );

  it.each(MONTH_NAMES)('writes the short name "$short"', ({ short, day }) => {
    expect(formatMonthName(day, 'short')).toBe(short);
  });

  it.each(MONTH_NAMES)(
    'writes the short name of $long as formatDay does',
    ({ day }) => {
      expect(`1 ${formatMonthName(day, 'short')} 2026`).toBe(formatDay(day));
    },
  );

  it('is re-exported by the barrel', () => {
    expect(utils.formatMonthName).toBe(formatMonthName);
  });
});
