import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_TYPE_DETAILS,
  ACCOUNT_TYPES,
  isAccountType,
} from './accountTypes.ts';

// Account types (design log Q6, Q7): the five kinds of Account, verbatim
// from store.js TYPES, each with its label, Goal kind and Projection rule.
// The type's colour is the Token theme.color.account[type], not domain.

describe('ACCOUNT_TYPES', () => {
  it('lists the five account types in the order of store.js', () => {
    expect(ACCOUNT_TYPES).toEqual([
      'income',
      'spending',
      'savings',
      'card',
      'mortgage',
    ]);
  });
});

describe('ACCOUNT_TYPE_DETAILS', () => {
  it.each([
    {
      type: 'income',
      label: 'Income',
      goalKind: 'grow',
      projectionRule: 'Recurring items only',
    },
    {
      type: 'spending',
      label: 'Spending',
      goalKind: 'grow',
      projectionRule: 'Recurring items + typical variable spending',
    },
    {
      type: 'savings',
      label: 'Savings',
      goalKind: 'grow',
      projectionRule: 'Recurring items only',
    },
    {
      type: 'card',
      label: 'Credit card',
      goalKind: 'cap',
      projectionRule: 'Resets to 0 on settlement day',
    },
    {
      type: 'mortgage',
      label: 'Mortgage',
      goalKind: 'reduce',
      projectionRule: 'Recurring transfers + Sondertilgung',
    },
  ] as const)(
    'gives $type the label "$label", the goal kind $goalKind and the projection rule "$projectionRule", and nothing else',
    ({ type, label, goalKind, projectionRule }) => {
      expect(ACCOUNT_TYPE_DETAILS[type]).toStrictEqual({
        label,
        goalKind,
        projectionRule,
      });
    },
  );

  it('holds the five account types and no other', () => {
    expect(Object.keys(ACCOUNT_TYPE_DETAILS).sort()).toEqual(
      [...ACCOUNT_TYPES].sort(),
    );
  });
});

describe('isAccountType', () => {
  it.each(['income', 'spending', 'savings', 'card', 'mortgage'])(
    'accepts %s',
    (value) => {
      expect(isAccountType(value)).toBe(true);
    },
  );

  it.each([
    { case: 'an empty string', value: '' },
    { case: 'a label instead of a type', value: 'Credit card' },
    { case: 'a capitalised type', value: 'Income' },
    { case: 'a type with a space around it', value: ' card' },
    { case: 'an unknown type', value: 'checking' },
    { case: 'a Goal kind', value: 'grow' },
    { case: 'an object key every object has', value: 'toString' },
    { case: 'the constructor key', value: 'constructor' },
    { case: 'the prototype key', value: '__proto__' },
  ])('rejects $case', ({ value }) => {
    expect(isAccountType(value)).toBe(false);
  });

  it.each([
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a number', value: 0 },
    { case: 'a boolean', value: true },
    { case: 'an object', value: { type: 'card' } },
    { case: 'an array holding a type', value: ['card'] },
    { case: 'a boxed string', value: Object('card') as unknown },
  ])('rejects $case', ({ value }) => {
    expect(isAccountType(value)).toBe(false);
  });
});
