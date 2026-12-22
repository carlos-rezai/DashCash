import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import {
  computeBalanceCorrection,
  computeBalanceToday,
} from './balanceToday.ts';

// Balance today and Balance correction (design log Q11): the Balance today
// is the Anchor plus every Balance correction; editing the balance stores
// the difference to the Balance today as one Balance correction, none at 0.

describe('computeBalanceToday', () => {
  it('is the Anchor when there are no corrections', () => {
    expect(computeBalanceToday(toCents(141_200), [])).toBe(141_200);
  });

  it('adds one correction to the Anchor', () => {
    expect(computeBalanceToday(toCents(141_200), [toCents(11_760)])).toBe(
      152_960,
    );
  });

  it('adds several corrections to the Anchor', () => {
    expect(
      computeBalanceToday(toCents(100_000), [
        toCents(2_500),
        toCents(-700),
        toCents(12),
      ]),
    ).toBe(101_812);
  });

  it('keeps a negative Anchor negative without corrections', () => {
    expect(computeBalanceToday(toCents(-8_640), [])).toBe(-8_640);
  });

  it('adds negative corrections', () => {
    expect(
      computeBalanceToday(toCents(-8_640), [toCents(-1_360), toCents(-500)]),
    ).toBe(-10_500);
  });

  it('crosses zero when the corrections outweigh the Anchor', () => {
    expect(computeBalanceToday(toCents(5_000), [toCents(-7_500)])).toBe(-2_500);
  });

  it('is 0 when the corrections cancel the Anchor', () => {
    expect(
      computeBalanceToday(toCents(-8_640), [toCents(4_000), toCents(4_640)]),
    ).toBe(0);
  });
});

describe('computeBalanceCorrection', () => {
  it('is the positive difference when the entered balance is higher', () => {
    expect(computeBalanceCorrection(toCents(141_200), toCents(152_960))).toBe(
      11_760,
    );
  });

  it('is the negative difference when the entered balance is lower', () => {
    expect(computeBalanceCorrection(toCents(152_960), toCents(141_200))).toBe(
      -11_760,
    );
  });

  it('is 0 when the entered balance equals the Balance today', () => {
    expect(computeBalanceCorrection(toCents(152_960), toCents(152_960))).toBe(
      0,
    );
  });

  it('is the difference between two negative balances', () => {
    expect(computeBalanceCorrection(toCents(-8_640), toCents(-10_000))).toBe(
      -1_360,
    );
  });

  it('brings the Balance today to the entered balance', () => {
    const anchor = toCents(-8_640);
    const corrections = [toCents(2_000)];
    const balanceToday = computeBalanceToday(anchor, corrections);
    const entered = toCents(3_210);
    const correction = computeBalanceCorrection(balanceToday, entered);

    expect(computeBalanceToday(anchor, [...corrections, correction])).toBe(
      entered,
    );
  });
});
