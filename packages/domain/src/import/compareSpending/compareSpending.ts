import { toCents, type Cents } from '../../money/cents/cents.ts';

// This month's spending against the last month's, both 0 or above as `sumMonths`
// gives them: the first as a negative amount, the distance between the two, and
// which way it goes.
export function compareSpending(
  current: Cents,
  previous: Cents,
): { spent: Cents; difference: Cents; isMore: boolean } {
  return {
    // Subtracted from 0: negating a spending of 0 would give -0.
    spent: toCents(0 - current),
    difference: toCents(Math.abs(current - previous)),
    isMore: current > previous,
  };
}
