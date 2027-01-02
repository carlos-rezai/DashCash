import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import { compareSpending } from './compareSpending.ts';

// This month's spending against the last month's, both 0 or above as `sumMonths`
// gives them. `toEqual` tells 0 from -0, so every 0 below also proves "never -0".

describe('compareSpending', () => {
  it.each([
    {
      case: 'less than the last month',
      current: 38_240,
      previous: 44_120,
      expected: { spent: -38_240, difference: 5_880, isMore: false },
    },
    {
      case: 'more than the last month',
      current: 44_120,
      previous: 38_240,
      expected: { spent: -44_120, difference: 5_880, isMore: true },
    },
    {
      case: 'one cent less',
      current: 4_217,
      previous: 4_218,
      expected: { spent: -4_217, difference: 1, isMore: false },
    },
    {
      case: 'one cent more',
      current: 4_219,
      previous: 4_218,
      expected: { spent: -4_219, difference: 1, isMore: true },
    },
    {
      case: 'as much as the last month',
      current: 4_218,
      previous: 4_218,
      expected: { spent: -4_218, difference: 0, isMore: false },
    },
    {
      case: 'nothing this month',
      current: 0,
      previous: 4_218,
      expected: { spent: 0, difference: 4_218, isMore: false },
    },
    {
      case: 'nothing in the last month',
      current: 4_218,
      previous: 0,
      expected: { spent: -4_218, difference: 4_218, isMore: true },
    },
    {
      case: 'nothing in either month',
      current: 0,
      previous: 0,
      expected: { spent: 0, difference: 0, isMore: false },
    },
  ])('compares spending of $case', ({ current, previous, expected }) => {
    expect(compareSpending(toCents(current), toCents(previous))).toEqual(
      expected,
    );
  });
});
