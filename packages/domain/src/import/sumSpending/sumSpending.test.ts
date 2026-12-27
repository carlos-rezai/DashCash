import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import { sumSpending } from './sumSpending.ts';

// Total spending (design log Q16, P2): the sum of the amounts below 0, itself
// at most 0. `toBe` tells 0 from -0, so every 0 below also proves "never -0".

function rowsOf(amounts: readonly number[]) {
  return amounts.map((amount) => ({ cents: toCents(amount) }));
}

describe('sumSpending', () => {
  it('leaves income out when both signs are mixed', () => {
    expect(sumSpending(rowsOf([-4_218, 50_000, -1, 1]))).toBe(-4_219);
  });

  it('is 0 when there is only income', () => {
    expect(sumSpending(rowsOf([50_000, 1_250]))).toBe(0);
  });

  it('adds every amount when there is only spending', () => {
    expect(sumSpending(rowsOf([-4_218, -2_399, -840]))).toBe(-7_457);
  });

  it('is 0 without rows', () => {
    expect(sumSpending([])).toBe(0);
  });

  it('is 0, never -0, when the only amount is -0', () => {
    expect(sumSpending(rowsOf([-0]))).toBe(0);
  });

  it("gives the prototype's −557,83 € for the amounts of importSample", () => {
    const importSampleAmounts = [
      -4_218, -2_399, -840, -3_177, -1_099, -1_900, -1_465, -2_990, -5_602,
      -2_490, -10_000, -2_750, -4_599, -1_230, -1_800, -3_864, -1_690, -2_990,
      -680,
    ];

    expect(sumSpending(rowsOf(importSampleAmounts))).toBe(-55_783);
  });
});
