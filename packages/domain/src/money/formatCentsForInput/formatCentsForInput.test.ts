import { describe, expect, it } from 'vitest';
import { toCents } from '../cents/cents.ts';
import { parseEuros } from '../parseEuros/parseEuros.ts';
import { formatCentsForInput } from './formatCentsForInput.ts';

// Euro input format (design log Q9, store.js inputEur): German grouping and
// exactly two decimals, a hyphen-minus for negatives, no euro sign, no sign
// for 0. Whatever it writes into an input, parseEuros reads back as the same
// cents.

const AMOUNTS = [
  { case: 'grouping', cents: 152_960, expected: '1.529,60' },
  { case: 'a round amount', cents: 9_000_000, expected: '90.000,00' },
  { case: 'a negative amount', cents: -8_640, expected: '-86,40' },
  { case: 'zero', cents: 0, expected: '0,00' },
  { case: 'a small amount', cents: 5, expected: '0,05' },
  { case: 'a small negative amount', cents: -5, expected: '-0,05' },
  {
    case: 'an amount above a million',
    cents: 123_456_789,
    expected: '1.234.567,89',
  },
];

describe('formatCentsForInput', () => {
  it.each(AMOUNTS)(
    'writes $cents cents ($case) as "$expected"',
    ({ cents, expected }) => {
      expect(formatCentsForInput(toCents(cents))).toBe(expected);
    },
  );

  it.each(AMOUNTS)(
    'writes $cents cents ($case) so parseEuros reads it back',
    ({ cents }) => {
      expect(parseEuros(formatCentsForInput(toCents(cents)))).toBe(cents);
    },
  );
});
