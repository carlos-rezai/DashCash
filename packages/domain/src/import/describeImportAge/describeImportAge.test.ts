import { afterEach, describe, expect, it, vi } from 'vitest';
import { describeImportAge } from './describeImportAge.ts';

// How long ago an account's Last import was (design log Q32, store.js
// importAge): "today", "yesterday", else "3 days ago", in calendar days. A day
// after Today reads "today" (A6).

const TODAY = '2026-10-26';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('describeImportAge', () => {
  it.each([
    { days: 0, lastImport: '2026-10-26', expected: 'today' },
    { days: 1, lastImport: '2026-10-25', expected: 'yesterday' },
    { days: 2, lastImport: '2026-10-24', expected: '2 days ago' },
    { days: 3, lastImport: '2026-10-23', expected: '3 days ago' },
    { days: 400, lastImport: '2025-09-21', expected: '400 days ago' },
  ])('reads $days days as "$expected"', ({ lastImport, expected }) => {
    expect(describeImportAge(lastImport, TODAY)).toBe(expected);
  });

  describe('reads a day after Today as "today"', () => {
    it.each([
      { case: 'the next day', lastImport: '2026-10-27' },
      { case: 'three days later', lastImport: '2026-10-29' },
      { case: 'a year later', lastImport: '2027-10-26' },
    ])('$case', ({ lastImport }) => {
      expect(describeImportAge(lastImport, TODAY)).toBe('today');
    });
  });

  describe('counts calendar days over an end', () => {
    it.each([
      {
        end: 'a month of 30 days',
        lastImport: '2026-09-30',
        today: '2026-10-01',
        expected: 'yesterday',
      },
      {
        end: 'a month of 31 days',
        lastImport: '2026-10-30',
        today: '2026-11-02',
        expected: '3 days ago',
      },
      {
        end: 'a year',
        lastImport: '2026-12-31',
        today: '2027-01-01',
        expected: 'yesterday',
      },
      {
        end: 'a year, days apart',
        lastImport: '2026-12-30',
        today: '2027-01-02',
        expected: '3 days ago',
      },
      {
        end: 'a February with 29 days',
        lastImport: '2028-02-28',
        today: '2028-03-01',
        expected: '2 days ago',
      },
      {
        end: 'a February with 28 days',
        lastImport: '2026-02-28',
        today: '2026-03-01',
        expected: 'yesterday',
      },
    ])('of $end', ({ lastImport, today, expected }) => {
      expect(describeImportAge(lastImport, today)).toBe(expected);
    });
  });

  describe('neither gains nor loses a day when the clocks change', () => {
    // In Berlin 29 March 2026 has 23 hours and 25 October 2026 has 25.
    it.each([
      {
        change: 'forward, the day after',
        lastImport: '2026-03-29',
        today: '2026-03-30',
        expected: 'yesterday',
      },
      {
        change: 'forward, two days over it',
        lastImport: '2026-03-28',
        today: '2026-03-30',
        expected: '2 days ago',
      },
      {
        change: 'back, the day after',
        lastImport: '2026-10-25',
        today: '2026-10-26',
        expected: 'yesterday',
      },
      {
        change: 'back, two days over it',
        lastImport: '2026-10-24',
        today: '2026-10-26',
        expected: '2 days ago',
      },
    ])('$change', ({ lastImport, today, expected }) => {
      vi.stubEnv('TZ', 'Europe/Berlin');
      // The zone took effect: its clocks change between the two days.
      expect(new Date(`${lastImport}T00:00`).getTimezoneOffset()).not.toBe(
        new Date(`${today}T00:00`).getTimezoneOffset(),
      );

      expect(describeImportAge(lastImport, today)).toBe(expected);
    });
  });
});
