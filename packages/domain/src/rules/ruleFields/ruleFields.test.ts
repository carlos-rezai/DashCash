import { describe, expect, it } from 'vitest';
import { isRuleField, RULE_FIELD_LABELS, RULE_FIELDS } from './ruleFields.ts';

// Rule fields (design log Q6): the text of a transaction a Rule reads. The
// labels are verbatim from store.js `field` and RuleList's `fieldOpts`.

describe('RULE_FIELDS', () => {
  it('lists the four rule fields, merchant first and both together last', () => {
    expect(RULE_FIELDS).toEqual([
      'merchant',
      'paypalPurpose',
      'klarnaPurpose',
      'merchantAndPurpose',
    ]);
  });
});

describe('RULE_FIELD_LABELS', () => {
  it('labels each rule field, and nothing else', () => {
    expect(RULE_FIELD_LABELS).toStrictEqual({
      merchant: 'Merchant',
      paypalPurpose: 'Purpose · PayPal',
      klarnaPurpose: 'Purpose · Klarna',
      merchantAndPurpose: 'Merchant + purpose',
    });
  });
});

describe('isRuleField', () => {
  it.each(['merchant', 'paypalPurpose', 'klarnaPurpose', 'merchantAndPurpose'])(
    'accepts %s',
    (value) => {
      expect(isRuleField(value)).toBe(true);
    },
  );

  it.each([
    { case: 'an empty string', value: '' },
    { case: 'a label instead of a field', value: 'Purpose · PayPal' },
    { case: 'a field in the wrong case', value: 'paypalpurpose' },
    { case: 'a field with a space around it', value: ' merchant' },
    { case: 'an unknown field', value: 'purpose' },
    { case: 'an object key every object has', value: 'toString' },
    { case: 'the constructor key', value: 'constructor' },
    { case: 'the prototype key', value: '__proto__' },
  ])('rejects $case', ({ value }) => {
    expect(isRuleField(value)).toBe(false);
  });

  it.each([
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a number', value: 0 },
    { case: 'a boolean', value: true },
    { case: 'an object', value: { field: 'merchant' } },
    { case: 'an array holding a field', value: ['merchant'] },
    { case: 'a boxed string', value: Object('merchant') as unknown },
  ])('rejects $case', ({ value }) => {
    expect(isRuleField(value)).toBe(false);
  });
});
