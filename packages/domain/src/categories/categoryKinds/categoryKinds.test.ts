import { describe, expect, it } from 'vitest';
import {
  CATEGORY_KIND_LABELS,
  CATEGORY_KINDS,
  isCategoryKind,
} from './categoryKinds.ts';

// Category kinds (design log Q5, Q6): the three kinds of Category, verbatim
// from store.js `kind`, with the labels of CategoryList's `kindLabel`.

describe('CATEGORY_KINDS', () => {
  it('lists the three category kinds in the order of the prototype', () => {
    expect(CATEGORY_KINDS).toEqual(['variable', 'fixed', 'income']);
  });
});

describe('CATEGORY_KIND_LABELS', () => {
  it('labels each category kind, and nothing else', () => {
    expect(CATEGORY_KIND_LABELS).toStrictEqual({
      variable: 'Variable',
      fixed: 'Fixed',
      income: 'Income',
    });
  });
});

describe('isCategoryKind', () => {
  it.each(['variable', 'fixed', 'income'])('accepts %s', (value) => {
    expect(isCategoryKind(value)).toBe(true);
  });

  it.each([
    { case: 'an empty string', value: '' },
    { case: 'a label instead of a kind', value: 'Variable' },
    { case: 'a kind with a space around it', value: ' fixed' },
    { case: 'an unknown kind', value: 'transfer' },
    { case: 'an Account type', value: 'savings' },
    { case: 'an object key every object has', value: 'toString' },
    { case: 'the constructor key', value: 'constructor' },
    { case: 'the prototype key', value: '__proto__' },
  ])('rejects $case', ({ value }) => {
    expect(isCategoryKind(value)).toBe(false);
  });

  it.each([
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a number', value: 0 },
    { case: 'a boolean', value: true },
    { case: 'an object', value: { kind: 'fixed' } },
    { case: 'an array holding a kind', value: ['fixed'] },
    { case: 'a boxed string', value: Object('fixed') as unknown },
  ])('rejects $case', ({ value }) => {
    expect(isCategoryKind(value)).toBe(false);
  });
});
