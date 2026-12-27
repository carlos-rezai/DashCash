import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import { sumMonths } from './sumMonths.ts';

// Spending and income of the month of Today and of the one before (design log
// Q17), both as positive sums. `toEqual` tells 0 from -0, so every 0 below also
// proves "never -0".

const TODAY = '2026-10-26';

const NOTHING = { spending: 0, income: 0 };

function bothSignsOn(day: string) {
  return [
    { day, cents: toCents(-700) },
    { day, cents: toCents(300) },
  ];
}

describe('sumMonths', () => {
  it('sums the spending and the income of both months', () => {
    expect(
      sumMonths(
        [
          { day: '2026-10-25', cents: toCents(-4_218) },
          { day: '2026-09-12', cents: toCents(30_000) },
          { day: '2026-10-24', cents: toCents(50_000) },
          { day: '2026-09-30', cents: toCents(-2_399) },
          { day: '2026-10-02', cents: toCents(-840) },
          { day: '2026-09-03', cents: toCents(-1_250) },
          { day: '2026-10-02', cents: toCents(1) },
          { day: '2026-09-03', cents: toCents(75) },
        ],
        TODAY,
      ),
    ).toEqual({
      current: { spending: 5_058, income: 50_001 },
      previous: { spending: 3_649, income: 30_075 },
    });
  });

  it.each([
    { case: 'the first day of this month', day: '2026-10-01' },
    { case: 'the last day of this month', day: '2026-10-31' },
  ])('counts $case in this month alone', ({ day }) => {
    expect(sumMonths(bothSignsOn(day), TODAY)).toEqual({
      current: { spending: 700, income: 300 },
      previous: NOTHING,
    });
  });

  it.each([
    { case: 'the first day of the last month', day: '2026-09-01' },
    { case: 'the last day of the last month', day: '2026-09-30' },
  ])('counts $case in the last month alone', ({ day }) => {
    expect(sumMonths(bothSignsOn(day), TODAY)).toEqual({
      current: NOTHING,
      previous: { spending: 700, income: 300 },
    });
  });

  it.each([
    { case: 'the day just before the last month', day: '2026-08-31' },
    { case: 'the day just after this month', day: '2026-11-01' },
    { case: 'this month a year earlier', day: '2025-10-26' },
    { case: 'this month a year later', day: '2027-10-26' },
    { case: 'the last month a year earlier', day: '2025-09-26' },
    { case: 'the last month a year later', day: '2027-09-26' },
  ])('leaves $case out', ({ day }) => {
    expect(sumMonths(bothSignsOn(day), TODAY)).toEqual({
      current: NOTHING,
      previous: NOTHING,
    });
  });

  it.each([
    { case: 'first', today: '2026-10-01' },
    { case: 'last', today: '2026-10-31' },
  ])(
    'gives the whole two months when Today is the $case day of its month',
    ({ today }) => {
      expect(
        sumMonths(
          [
            { day: '2026-10-31', cents: toCents(-4_218) },
            { day: '2026-10-01', cents: toCents(50_000) },
            { day: '2026-09-30', cents: toCents(-2_399) },
            { day: '2026-09-01', cents: toCents(30_000) },
          ],
          today,
        ),
      ).toEqual({
        current: { spending: 4_218, income: 50_000 },
        previous: { spending: 2_399, income: 30_000 },
      });
    },
  );

  it('compares January with the December before it', () => {
    expect(
      sumMonths(
        [
          { day: '2027-01-01', cents: toCents(-4_218) },
          { day: '2027-01-31', cents: toCents(50_000) },
          { day: '2026-12-31', cents: toCents(-2_399) },
          { day: '2026-12-01', cents: toCents(30_000) },
          { day: '2026-11-30', cents: toCents(-11) },
          { day: '2026-01-15', cents: toCents(-22) },
          { day: '2027-12-15', cents: toCents(-44) },
          { day: '2025-12-15', cents: toCents(-88) },
        ],
        '2027-01-15',
      ),
    ).toEqual({
      current: { spending: 4_218, income: 50_000 },
      previous: { spending: 2_399, income: 30_000 },
    });
  });

  it.each([
    { today: '2026-11-15', previous: '2026-10-31' },
    { today: '2026-12-15', previous: '2026-11-30' },
    { today: '2028-03-31', previous: '2028-02-29' },
  ])('counts $previous in the last month on $today', ({ today, previous }) => {
    expect(
      sumMonths(
        [
          { day: today, cents: toCents(-4_218) },
          { day: previous, cents: toCents(-2_399) },
        ],
        today,
      ),
    ).toEqual({
      current: { spending: 4_218, income: 0 },
      previous: { spending: 2_399, income: 0 },
    });
  });

  it('has 0 spending in months of only income', () => {
    expect(
      sumMonths(
        [
          { day: '2026-10-24', cents: toCents(50_000) },
          { day: '2026-09-12', cents: toCents(30_000) },
        ],
        TODAY,
      ),
    ).toEqual({
      current: { spending: 0, income: 50_000 },
      previous: { spending: 0, income: 30_000 },
    });
  });

  it('has 0 income in months of only spending', () => {
    expect(
      sumMonths(
        [
          { day: '2026-10-24', cents: toCents(-4_218) },
          { day: '2026-09-12', cents: toCents(-2_399) },
        ],
        TODAY,
      ),
    ).toEqual({
      current: { spending: 4_218, income: 0 },
      previous: { spending: 2_399, income: 0 },
    });
  });

  it('has twice 0 in both months without rows', () => {
    expect(sumMonths([], TODAY)).toEqual({
      current: NOTHING,
      previous: NOTHING,
    });
  });

  it('has twice 0, never -0, when the only amounts are -0', () => {
    expect(
      sumMonths(
        [
          { day: '2026-10-24', cents: toCents(-0) },
          { day: '2026-09-12', cents: toCents(-0) },
        ],
        TODAY,
      ),
    ).toEqual({ current: NOTHING, previous: NOTHING });
  });
});
