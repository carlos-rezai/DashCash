import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseBankDay } from './parseBankDay.ts';

// The day a bank writes in its file (design log Q13 and C9): day, month and
// year with full stops, the year of two digits always 20xx, or the ISO form.
// With full stops, day and month may have one digit; the ISO form keeps two.
// Outer spaces are dropped; a day the calendar lacks, and any other text, is
// null.

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('parseBankDay', () => {
  describe('reads each of the three forms', () => {
    it.each([
      { form: 'a year of four digits', text: '25.10.2026' },
      { form: 'a year of two digits', text: '25.10.26' },
      { form: 'the ISO form', text: '2026-10-25' },
    ])('$form', ({ text }) => {
      expect(parseBankDay(text)).toBe('2026-10-25');
    });
  });

  it('reads a year of two digits as 20xx, also late in the century', () => {
    expect(parseBankDay('25.10.99')).toBe('2099-10-25');
  });

  describe('reads a day or a month of one digit', () => {
    it.each([
      { text: '5.7.2026', expected: '2026-07-05' },
      { text: '05.7.2026', expected: '2026-07-05' },
      { text: '5.07.2026', expected: '2026-07-05' },
      { text: '5.7.26', expected: '2026-07-05' },
      { text: '5.10.2026', expected: '2026-10-05' },
      { text: '25.7.2026', expected: '2026-07-25' },
    ])('reads "$text" as $expected', ({ text, expected }) => {
      expect(parseBankDay(text)).toBe(expected);
    });
  });

  describe('reads the first and the last day of a year', () => {
    it.each([
      { text: '01.01.2026', expected: '2026-01-01' },
      { text: '01.01.26', expected: '2026-01-01' },
      { text: '2026-01-01', expected: '2026-01-01' },
      { text: '31.12.2026', expected: '2026-12-31' },
      { text: '31.12.26', expected: '2026-12-31' },
      { text: '2026-12-31', expected: '2026-12-31' },
    ])('reads "$text" as $expected', ({ text, expected }) => {
      expect(parseBankDay(text)).toBe(expected);
    });
  });

  describe('reads 29 February in a leap year', () => {
    it.each([
      { text: '29.02.2028', expected: '2028-02-29' },
      { text: '29.2.28', expected: '2028-02-29' },
      { text: '2028-02-29', expected: '2028-02-29' },
      { text: '29.02.2000', expected: '2000-02-29' },
    ])('reads "$text" as $expected', ({ text, expected }) => {
      expect(parseBankDay(text)).toBe(expected);
    });
  });

  describe('reads the day the same in every local time zone', () => {
    // One zone east of Greenwich, where a local midnight is still the day
    // before in UTC, and one west of it, where a midnight in UTC is still the
    // day before at home.
    it.each([
      { zone: 'Europe/Berlin', minutesBehindUtc: -120 },
      { zone: 'America/Los_Angeles', minutesBehindUtc: 420 },
    ])('in $zone', ({ zone, minutesBehindUtc }) => {
      vi.stubEnv('TZ', zone);
      // The zone took effect.
      expect(new Date(2026, 9, 25).getTimezoneOffset()).toBe(minutesBehindUtc);

      expect(parseBankDay('25.10.2026')).toBe('2026-10-25');
    });
  });

  describe('drops outer spaces', () => {
    it.each([
      { text: ' 25.10.2026' },
      { text: '25.10.26  ' },
      { text: '  2026-10-25 ' },
    ])('"$text"', ({ text }) => {
      expect(parseBankDay(text)).toBe('2026-10-25');
    });
  });

  describe('reads a day the calendar lacks as null', () => {
    it.each([
      { case: '29 February in another year', text: '29.02.2026' },
      { case: '29 February in another year, ISO', text: '2026-02-29' },
      { case: '29 February in 2100, no leap year', text: '29.02.2100' },
      { case: '31 April', text: '31.04.2026' },
      { case: '31 June', text: '31.06.2026' },
      { case: '31 June, month of one digit', text: '31.6.2026' },
      { case: '31 June, ISO', text: '2026-06-31' },
      { case: '31 September', text: '31.09.2026' },
      { case: '31 November', text: '31.11.26' },
      { case: 'month 13', text: '25.13.2026' },
      { case: 'month 13, ISO', text: '2026-13-25' },
      { case: 'month 0', text: '25.00.2026' },
      { case: 'month 0, one digit', text: '25.0.2026' },
      { case: 'month 0, ISO', text: '2026-00-25' },
      { case: 'day 0', text: '00.10.2026' },
      { case: 'day 0, one digit', text: '0.7.2026' },
      { case: 'day 0, ISO', text: '2026-10-00' },
      { case: 'day 32', text: '32.10.2026' },
      { case: 'day 32, ISO', text: '2026-10-32' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankDay(text)).toBeNull();
    });
  });

  describe('reads a part with too many or too few digits as null', () => {
    it.each([
      { case: 'a day of three digits', text: '025.10.2026' },
      { case: 'a day of three digits, ISO', text: '2026-10-025' },
      { case: 'a month of three digits', text: '25.010.2026' },
      { case: 'a month of three digits, ISO', text: '2026-010-25' },
      { case: 'a year of one digit', text: '25.10.6' },
      { case: 'a year of three digits', text: '25.10.026' },
      { case: 'a year of three digits, ISO', text: '026-10-25' },
      { case: 'one digit for month and day, ISO', text: '2026-7-5' },
      { case: 'one digit for the month, ISO', text: '2026-7-25' },
      { case: 'one digit for the day, ISO', text: '2026-10-5' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankDay(text)).toBeNull();
    });
  });

  describe('reads a day with more text before or after it as null', () => {
    it.each([
      { case: 'a word before', text: 'am 25.10.2026' },
      { case: 'a word before, ISO', text: 'am 2026-10-25' },
      { case: 'a time after', text: '25.10.2026 12:00' },
      { case: 'a time after, ISO', text: '2026-10-25T12:00' },
      { case: 'a second line', text: '25.10.2026\n26.10.2026' },
    ])('$case', ({ text }) => {
      expect(parseBankDay(text)).toBeNull();
    });
  });

  describe('reads any other text as null', () => {
    it.each([
      { case: 'an empty text', text: '' },
      { case: 'only spaces', text: '   ' },
      { case: 'a word', text: 'Buchungstag' },
      { case: 'slashes, the year first', text: '2026/10/25' },
      { case: 'slashes, the day first', text: '25/10/2026' },
      { case: 'spaces inside', text: '25. 10. 2026' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankDay(text)).toBeNull();
    });
  });
});
