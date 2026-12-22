import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as centsByPath from '@dashcash/domain/money/cents/cents';
import { isCents, toCents } from './cents.ts';

// Cents (design log Q16, Q17): money as a whole number of euro cents, the
// branded type every money value carries; toCents makes one from a safe
// integer and refuses everything else.

describe('toCents', () => {
  it.each([
    { case: 'zero', value: 0 },
    { case: 'one cent', value: 1 },
    { case: 'a positive amount', value: 123_456 },
    { case: 'minus one cent', value: -1 },
    { case: 'a negative amount', value: -8_640 },
    { case: 'the largest safe integer', value: Number.MAX_SAFE_INTEGER },
    { case: 'the smallest safe integer', value: Number.MIN_SAFE_INTEGER },
  ])('returns $case unchanged', ({ value }) => {
    expect(toCents(value)).toBe(value);
  });

  it.each([
    { case: 'a half cent', value: 0.5 },
    { case: 'a negative fraction', value: -1.5 },
    { case: 'euros with cents as a fraction', value: 12.34 },
    { case: 'a fraction just above an integer', value: 1 + Number.EPSILON },
    { case: 'NaN', value: Number.NaN },
    { case: 'positive infinity', value: Number.POSITIVE_INFINITY },
    { case: 'negative infinity', value: Number.NEGATIVE_INFINITY },
    {
      case: 'the integer above the largest safe integer',
      value: Number.MAX_SAFE_INTEGER + 1,
    },
    {
      case: 'the integer below the smallest safe integer',
      value: Number.MIN_SAFE_INTEGER - 1,
    },
    { case: 'a large unsafe integer', value: 2 ** 60 },
  ])('throws a RangeError naming $case', ({ value }) => {
    expect(() => toCents(value)).toThrow(RangeError);
    expect(() => toCents(value)).toThrow(String(value));
  });
});

// isCents (11 design log Q28): the guard the Contract checks a money value
// with; true for a safe integer, false for everything else.
describe('isCents', () => {
  it.each([
    { case: 'zero', value: 0 },
    { case: 'one cent', value: 1 },
    { case: 'a positive amount', value: 354_612 },
    { case: 'minus one cent', value: -1 },
    { case: 'a negative amount', value: -8_640 },
    { case: 'the largest safe integer', value: Number.MAX_SAFE_INTEGER },
    { case: 'the smallest safe integer', value: Number.MIN_SAFE_INTEGER },
  ])('accepts $case', ({ value }) => {
    expect(isCents(value)).toBe(true);
  });

  it.each([
    { case: 'a half cent', value: 0.5 },
    { case: 'a negative fraction', value: -1.5 },
    { case: 'euros with cents as a fraction', value: 15.296 },
    { case: 'a fraction just above an integer', value: 1 + Number.EPSILON },
    {
      case: 'the integer above the largest safe integer',
      value: Number.MAX_SAFE_INTEGER + 1,
    },
    {
      case: 'the integer below the smallest safe integer',
      value: Number.MIN_SAFE_INTEGER - 1,
    },
    { case: 'a large unsafe integer', value: 2 ** 60 },
    { case: 'NaN', value: Number.NaN },
    { case: 'positive infinity', value: Number.POSITIVE_INFINITY },
    { case: 'negative infinity', value: Number.NEGATIVE_INFINITY },
  ])('refuses $case', ({ value }) => {
    expect(isCents(value)).toBe(false);
  });

  it.each([
    { case: 'a numeric string', value: '100' },
    { case: 'an empty string', value: '' },
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a boolean', value: true },
    { case: 'a bigint', value: 100n },
    { case: 'a Number object', value: new Number(100) },
    { case: 'an array holding an integer', value: [100] },
    { case: 'an empty object', value: {} },
    { case: 'a symbol', value: Symbol('cents') },
    { case: 'a function', value: () => 100 },
  ])('refuses $case, which is no number', ({ value }) => {
    expect(isCents(value)).toBe(false);
  });

  it('narrows an unknown value to Cents', () => {
    const value: unknown = 2_500;

    expect(isCents(value) ? toCents(value + 1) : undefined).toBe(2_501);
  });
});

describe('the @dashcash/domain package', () => {
  it('resolves the cents module by its path', () => {
    expect(centsByPath.toCents).toBe(toCents);
  });

  it('is private, an ES module package at 0.0.0 that exports each module by its path', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
    ) as Record<string, unknown>;

    expect(manifest).toMatchObject({
      name: '@dashcash/domain',
      private: true,
      version: '0.0.0',
      type: 'module',
    });
    expect(manifest['exports']).toEqual({ './*': './src/*.ts' });
  });
});
