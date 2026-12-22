import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_TYPES,
  type AccountType,
} from '../../accounts/accountTypes/accountTypes.ts';
import { toCents } from '../../money/cents/cents.ts';
import { describeGoal } from './describeGoal.ts';

// The goal sentence (design log Q10, store.js goalText): a Goal of 0 is no
// goal; any other Goal reads by the Account type's Goal kind, grow ("Grow
// by"), cap ("Stay under") or reduce ("Reduce by"), followed by the amount
// through formatCents and " per month". A negative goal reads as entered.

const NBSP = '\u00a0';
const MINUS = '\u2212';

describe('describeGoal', () => {
  describe('reads a grow Goal as "Grow by … per month"', () => {
    it.each([
      { type: 'income' },
      { type: 'spending' },
      { type: 'savings' },
    ] as const)('for $type', ({ type }) => {
      expect(describeGoal(type, toCents(5_000))).toBe(
        `Grow by 50,00${NBSP}€ per month`,
      );
    });
  });

  it('reads a cap Goal as "Stay under … per month" for a credit card', () => {
    expect(describeGoal('card', toCents(15_000))).toBe(
      `Stay under 150,00${NBSP}€ per month`,
    );
  });

  it('reads a reduce Goal as "Reduce by … per month" for a mortgage', () => {
    expect(describeGoal('mortgage', toCents(95_500))).toBe(
      `Reduce by 955,00${NBSP}€ per month`,
    );
  });

  describe('reads a Goal of 0 as "No goal" on every Goal kind', () => {
    it.each(ACCOUNT_TYPES.map((type: AccountType) => ({ type })))(
      'for $type',
      ({ type }) => {
        expect(describeGoal(type, toCents(0))).toBe('No goal');
      },
    );
  });

  describe('reads a negative Goal as entered, with the minus of formatCents', () => {
    it.each([
      { type: 'income', expected: `Grow by ${MINUS}50,00${NBSP}€ per month` },
      {
        type: 'card',
        expected: `Stay under ${MINUS}50,00${NBSP}€ per month`,
      },
      {
        type: 'mortgage',
        expected: `Reduce by ${MINUS}50,00${NBSP}€ per month`,
      },
    ] as const)('for $type as $expected', ({ type, expected }) => {
      expect(describeGoal(type, toCents(-5_000))).toBe(expected);
    });
  });

  it('keeps the no-break space of formatCents before the euro sign', () => {
    const sentence = describeGoal('card', toCents(15_000));

    expect(sentence).toContain(`150,00${NBSP}€`);
    expect(sentence).not.toContain('150,00 €');
  });
});
